import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/permissions";
import { createMediaStorageClient, getTutorialVideoUploadLimitMb, mediaStorageErrorMessage } from "@/lib/supabase/media-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const videoTypes = { "video/mp4": "mp4", "video/webm": "webm" } as const;
const bucket = "tutorial-videos";

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Nguồn gửi yêu cầu không hợp lệ." }, { status: 403 });
  }
  await requireAdmin();

  let input: unknown;
  try { input = await request.json(); }
  catch { return NextResponse.json({ error: "Dữ liệu tải video không hợp lệ." }, { status: 400 }); }
  if (!input || typeof input !== "object") return NextResponse.json({ error: "Dữ liệu tải video không hợp lệ." }, { status: 400 });
  const data = input as Record<string, unknown>;
  const uploadLimitMb = getTutorialVideoUploadLimitMb();
  const uploadLimitBytes = uploadLimitMb * 1024 * 1024;
  if (typeof data.size !== "number" || !Number.isSafeInteger(data.size) || data.size < 1) {
    return NextResponse.json({ error: "Tệp video phải có dung lượng lớn hơn 0 byte." }, { status: 400 });
  }
  if (data.size > uploadLimitBytes) {
    return NextResponse.json({ error: `Supabase Storage hiện cho phép tối đa ${uploadLimitMb} MB mỗi video. Hãy nén video hoặc dùng liên kết YouTube.` }, { status: 413 });
  }
  if (typeof data.contentType !== "string" || !Object.hasOwn(videoTypes, data.contentType)) {
    return NextResponse.json({ error: "Chỉ hỗ trợ tệp video MP4 hoặc WebM." }, { status: 415 });
  }

  try {
    const contentType = data.contentType as keyof typeof videoTypes;
    const path = `tutorial-videos/${randomUUID()}.${videoTypes[contentType]}`;
    const supabase = createMediaStorageClient();
    const { data: settings, error: bucketError } = await supabase.storage.getBucket(bucket);
    if (bucketError) throw bucketError;
    const maxBytes = Math.min(settings.file_size_limit ?? uploadLimitBytes, uploadLimitBytes);
    if (data.size > maxBytes) {
      return NextResponse.json({ error: `Bucket video hiện cho phép tối đa ${(maxBytes / 1024 / 1024).toLocaleString("vi-VN")} MB mỗi tệp.` }, { status: 413 });
    }
    const { data: signed, error } = await supabase.storage.from(bucket).createSignedUploadUrl(path, { upsert: false });
    if (error) throw error;
    const { data: publicFile } = supabase.storage.from(bucket).getPublicUrl(path);
    const endpoint = new URL("/storage/v1/upload/resumable/sign", publicFile.publicUrl);
    endpoint.hostname = endpoint.hostname.replace(/^([^.]+)\.supabase\.co$/, "$1.storage.supabase.co");
    return NextResponse.json({ path: signed.path, token: signed.token, url: publicFile.publicUrl, endpoint: endpoint.href }, { status: 200 });
  } catch (error) {
    console.error("Supabase Storage tutorial video signing failed:", error);
    return NextResponse.json({ error: mediaStorageErrorMessage(error, "Không thể chuẩn bị tải video lên Supabase Storage. Kiểm tra bucket tutorial-videos và giới hạn kích thước.") }, { status: 503 });
  }
}
