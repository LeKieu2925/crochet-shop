import { NextResponse } from "next/server";
import { askChartbox, ChartboxError, type ChartboxTurn } from "@/services/chartbox.service";
import { getPublishedChartAiContextBySlug } from "@/services/learning.service";

export const runtime = "nodejs";
const maxRequestBytes = 4_500_000;
const maxImageBytes = 3_000_000;
const rateWindowMs = 60_000;
const maxRequestsPerWindow = 8;
const requestsByAddress = new Map<string, number[]>();

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try { if (new URL(origin).origin !== new URL(request.url).origin) return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 403 }); }
    catch { return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 403 }); }
  }
  const address = clientAddress(request);
  if (!allowRequest(address)) return NextResponse.json({ error: "Bạn gửi câu hỏi hơi nhanh. Hãy chờ một phút rồi thử lại." }, { status: 429, headers: { "Retry-After": "60" } });

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maxRequestBytes) return NextResponse.json({ error: "Yêu cầu quá lớn. Hãy dùng ảnh PNG/JPEG nhỏ hơn 3 MB." }, { status: 413 });

  const raw = await readBoundedText(request, maxRequestBytes);
  if (raw === null) return invalidRequest();
  if (raw === false) return NextResponse.json({ error: "Yêu cầu quá lớn. Hãy dùng ảnh PNG/JPEG nhỏ hơn 3 MB." }, { status: 413 });

  let body: unknown;
  try { body = JSON.parse(raw); } catch { return invalidRequest(); }
  const turns = parseTurns(body);
  if (!turns) return invalidRequest();
  const chartSlug = (body as { chartSlug?: unknown }).chartSlug;
  if (chartSlug !== undefined && (typeof chartSlug !== "string" || chartSlug.length > 220 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(chartSlug))) return invalidRequest();

  try {
    const chartContext = typeof chartSlug === "string" ? await getPublishedChartAiContextBySlug(chartSlug) : undefined;
    if (typeof chartSlug === "string" && !chartContext) return NextResponse.json({ error: "Không tìm thấy chart đã xuất bản để dùng làm ngữ cảnh." }, { status: 404 });
    const answer = await askChartbox(turns, AbortSignal.timeout(45_000), chartContext ?? undefined);
    return NextResponse.json({ answer });
  } catch (error) {
    if (!(error instanceof ChartboxError)) console.error("Chartbox request failed:", error);
    if (error instanceof ChartboxError) {
      switch (error.kind) {
        case "missing_key": return NextResponse.json({ error: "Chartbox AI chưa được cấu hình API key ở máy chủ." }, { status: 503 });
        case "invalid_key": return NextResponse.json({ error: "Dịch vụ AI chưa được cấu hình đúng. Vui lòng thử lại sau." }, { status: 503 });
        case "invalid_image": return invalidRequest();
        case "timeout": return NextResponse.json({ error: "AI phản hồi quá lâu. Hãy thử gửi lại câu hỏi." }, { status: 504 });
        case "rate_limited": return NextResponse.json({ error: "Dịch vụ AI đang bận. Hãy chờ một chút rồi thử lại." }, { status: 429 });
        case "service_unavailable": return NextResponse.json({ error: "Gemini đang tạm quá tải. Hãy chờ một chút rồi gửi lại câu hỏi." }, { status: 503, headers: { "Retry-After": "3" } });
        default: return NextResponse.json({ error: "Chưa nhận được câu trả lời từ AI. Hãy thử lại sau." }, { status: 502 });
      }
    }
    return NextResponse.json({ error: "Đã có lỗi khi xử lý câu hỏi. Hãy thử lại sau." }, { status: 500 });
  }
}

function parseTurns(value: unknown): ChartboxTurn[] | null {
  if (!value || typeof value !== "object" || !Array.isArray((value as { messages?: unknown }).messages)) return null;
  const messages = (value as { messages: unknown[] }).messages;
  if (!messages.length || messages.length > 8) return null;
  const turns: ChartboxTurn[] = [];
  for (let index = 0; index < messages.length; index++) {
    const message = messages[index];
    if (!message || typeof message !== "object") return null;
    const { role, content, imageDataUrl } = message as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || content.trim().length < 1) return null;
    if (content.length > (role === "user" ? 1200 : 16000)) return null;
    if (index % 2 === 0 && role !== "user" || index % 2 === 1 && role !== "assistant") return null;
    const turn: ChartboxTurn = { role, content: content.trim() };
    if (imageDataUrl !== undefined) {
      if (role !== "user" || index !== messages.length - 1 || typeof imageDataUrl !== "string" || !validImageDataUrl(imageDataUrl)) return null;
      turn.imageDataUrl = imageDataUrl;
    }
    turns.push(turn);
  }
  if (turns.at(-1)?.role !== "user") return null;
  return turns;
}

function validImageDataUrl(value: string) {
  const match = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  const encoded = match[2];
  const byteLength = Math.floor(encoded.length * 3 / 4) - (encoded.endsWith("==") ? 2 : encoded.endsWith("=") ? 1 : 0);
  if (byteLength < 8 || byteLength > maxImageBytes) return false;
  try {
    const bytes = Buffer.from(encoded, "base64");
    const isPng = match[1] === "png" && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isJpeg = match[1] === "jpeg" && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    return isPng || isJpeg;
  } catch { return false; }
}

function clientAddress(request: Request) {
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function allowRequest(address: string) {
  const now = Date.now();
  const recent = (requestsByAddress.get(address) ?? []).filter((time) => now - time < rateWindowMs);
  if (recent.length >= maxRequestsPerWindow) return false;
  recent.push(now);
  requestsByAddress.set(address, recent);
  if (requestsByAddress.size > 2000) {
    for (const [key, times] of requestsByAddress) if (!times.some((time) => now - time < rateWindowMs)) requestsByAddress.delete(key);
  }
  return true;
}

function invalidRequest() { return NextResponse.json({ error: "Câu hỏi chưa hợp lệ. Hãy nhập tối đa 1.200 ký tự và chỉ đính kèm ảnh PNG/JPEG." }, { status: 400 }); }

async function readBoundedText(request: Request, limit: number): Promise<string | null | false> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) { await reader.cancel(); return false; }
      chunks.push(value);
    }
  } catch { return null; }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { return null; }
}
