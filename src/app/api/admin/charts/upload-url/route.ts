import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/permissions";
import { createMediaStorageClient, mediaStorageErrorMessage } from "@/lib/supabase/media-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const buckets = {
  image: { name: "chart-images", maxBytes: 10 * 1024 * 1024, types: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" } },
  pdf: { name: "chart-documents", maxBytes: 25 * 1024 * 1024, types: { "application/pdf": "pdf" } },
} as const;

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) return NextResponse.json({ error: "Nguồn gửi yêu cầu không hợp lệ." }, { status: 403 });
  await requireAdmin();
  let input: unknown;
  try { input = await request.json(); } catch { return NextResponse.json({ error: "Dữ liệu tải tệp không hợp lệ." }, { status: 400 }); }
  if (!input || typeof input !== "object") return NextResponse.json({ error: "Dữ liệu tải tệp không hợp lệ." }, { status: 400 });
  const data = input as Record<string, unknown>;
  const kind = data.kind === "image" ? "image" : data.kind === "pdf" ? "pdf" : null;
  if (!kind) return NextResponse.json({ error: "Loại tệp không được hỗ trợ." }, { status: 415 });
  const config = buckets[kind];
  if (typeof data.size !== "number" || !Number.isSafeInteger(data.size) || data.size < 1 || data.size > config.maxBytes) {
    return NextResponse.json({ error: kind === "image" ? "Mỗi ảnh tối đa 10 MB." : "Tài liệu PDF tối đa 25 MB." }, { status: 413 });
  }
  if (typeof data.contentType !== "string" || !Object.hasOwn(config.types, data.contentType)) {
    return NextResponse.json({ error: kind === "image" ? "Chỉ hỗ trợ JPEG, PNG, WebP hoặc GIF." : "Chỉ hỗ trợ PDF." }, { status: 415 });
  }
  try {
    const contentType = data.contentType as keyof typeof config.types;
    const path = `${kind === "image" ? "charts" : "pdfs"}/${randomUUID()}.${config.types[contentType]}`;
    const supabase = createMediaStorageClient();
    const { data: signed, error } = await supabase.storage.from(config.name).createSignedUploadUrl(path, { upsert: false });
    if (error) throw error;
    const { data: publicFile } = supabase.storage.from(config.name).getPublicUrl(path);
    return NextResponse.json({ path: signed.path, token: signed.token, url: publicFile.publicUrl, bucket: config.name }, { status: 200 });
  } catch (error) {
    console.error("Chart file signed upload URL creation failed:", error);
    return NextResponse.json({ error: mediaStorageErrorMessage(error, "Không thể chuẩn bị tải tệp lên Supabase Storage. Kiểm tra migration và bucket Chart.") }, { status: 503 });
  }
}
