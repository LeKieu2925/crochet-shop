import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/permissions";
import { createMediaStorageClient, mediaStorageErrorMessage } from "@/lib/supabase/media-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const maxImageBytes = 5 * 1024 * 1024;
const bucket = "tutorial-images";
const acceptedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
const extensions: Record<(typeof acceptedTypes)[number], string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif",
};

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Nguồn gửi yêu cầu không hợp lệ." }, { status: 403 });
  }
  await requireAdmin();

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > maxImageBytes + 64 * 1024) {
    return NextResponse.json({ error: "Ảnh vượt quá giới hạn 5 MB." }, { status: 413 });
  }
  let form: FormData;
  try { form = await request.formData(); }
  catch { return NextResponse.json({ error: "Không đọc được tệp tải lên." }, { status: 400 }); }

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Vui lòng chọn ảnh." }, { status: 400 });
  if (file.size > maxImageBytes) return NextResponse.json({ error: "Ảnh vượt quá giới hạn 5 MB." }, { status: 413 });
  if (!acceptedTypes.includes(file.type as (typeof acceptedTypes)[number])) {
    return NextResponse.json({ error: "Chỉ chấp nhận JPEG, PNG, WebP hoặc GIF." }, { status: 415 });
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!matchesImageSignature(bytes, file.type)) {
      return NextResponse.json({ error: "Nội dung tệp không khớp với định dạng ảnh đã chọn." }, { status: 415 });
    }
    const supabase = createMediaStorageClient();
    const objectPath = `tutorials/${randomUUID()}.${extensions[file.type as keyof typeof extensions]}`;
    const { data, error } = await supabase.storage.from(bucket).upload(objectPath, bytes, {
      cacheControl: "31536000", contentType: file.type, upsert: true,
    });
    if (error) throw error;
    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(data.path);
    return NextResponse.json({ url: publicData.publicUrl }, { status: 201 });
  } catch (error) {
    console.error("Supabase Storage tutorial image upload failed:", error);
    return NextResponse.json({ error: mediaStorageErrorMessage(error, "Không thể tải ảnh lên Supabase Storage. Kiểm tra bucket tutorial-images và cấu hình server.") }, { status: 503 });
  }
}

function matchesImageSignature(bytes: Buffer, type: string) {
  if (type === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (type === "image/gif") return bytes.subarray(0, 3).toString("ascii") === "GIF";
  if (type === "image/webp") return bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  return false;
}
