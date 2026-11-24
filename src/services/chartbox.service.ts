import "server-only";

const endpoint = "https://api.x.ai/v1/responses";
const model = "grok-4.7";

export type ChartboxTurn = { role: "user" | "assistant"; content: string; imageDataUrl?: string };

const instructions = `Bạn là Chartbox AI, trợ lý học móc len của Crochet Shop. Trả lời bằng tiếng Việt, thân thiện, rõ ràng và ưu tiên hướng dẫn từng bước. Giải thích ký hiệu chart và nêu rõ hệ ký hiệu/khu vực nếu cách viết có thể khác nhau (ví dụ US/UK). Khi tư vấn len/kim, hỏi thêm cỡ thành phẩm, độ rủ và mẫu nếu thiếu dữ kiện; khuyến nghị làm mẫu thử và kiểm tra gauge. Khi gỡ lỗi, nêu nguyên nhân có thể, cách kiểm tra và cách sửa an toàn. Không khẳng định chắc chắn khi không đủ dữ kiện; với ảnh chart, mô tả phần nhìn rõ và nói rõ chỗ nào chưa đọc được. Không bịa nội dung từ website hoặc đơn hàng.`;

export async function askChartbox(turns: ChartboxTurn[], signal: AbortSignal): Promise<string> {
  const apiKey = process.env.XAI_API_KEY?.trim();
  if (!apiKey) throw new ChartboxError("missing_key");

  const input = turns.map((turn) => ({
    role: turn.role,
    content: turn.imageDataUrl
      ? [
          { type: "input_text", text: turn.content },
          { type: "input_image", image_url: turn.imageDataUrl, detail: "high" },
        ]
      : turn.content,
  }));

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, instructions, input, max_output_tokens: 1400, store: false }),
      signal,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof DOMException && (error.name === "AbortError" || error.name === "TimeoutError")) throw new ChartboxError("timeout");
    throw new ChartboxError("upstream");
  }

  if (!response.ok) {
    if (response.status === 429) throw new ChartboxError("rate_limited");
    if (response.status === 401 || response.status === 403) throw new ChartboxError("invalid_key");
    console.error("xAI Responses API returned status:", response.status);
    throw new ChartboxError("upstream");
  }

  const payload: unknown = await response.json().catch(() => null);
  const answer = extractAnswer(payload);
  if (!answer) {
    console.error("xAI Responses API returned no text output");
    throw new ChartboxError("empty_response");
  }
  return answer;
}

function extractAnswer(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const body = payload as { output_text?: unknown; output?: unknown };
  if (typeof body.output_text === "string" && body.output_text.trim()) return body.output_text.trim();
  if (!Array.isArray(body.output)) return "";
  return body.output.flatMap((item) => {
    if (!item || typeof item !== "object" || (item as { type?: unknown }).type !== "message") return [];
    const content = (item as { content?: unknown }).content;
    if (!Array.isArray(content)) return [];
    return content.flatMap((part) => part && typeof part === "object" && (part as { type?: unknown }).type === "output_text" && typeof (part as { text?: unknown }).text === "string" ? [(part as { text: string }).text] : []);
  }).join("\n").trim();
}

export class ChartboxError extends Error {
  constructor(readonly kind: "missing_key" | "invalid_key" | "timeout" | "rate_limited" | "upstream" | "empty_response") {
    super(kind);
  }
}
