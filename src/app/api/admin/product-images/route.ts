import { PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/permissions";
import { getR2Client, getR2Config, getR2PublicUrl, r2UploadLimits } from "@/lib/cloudflare/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fileExtensions: Record<(typeof r2UploadLimits.acceptedTypes)[number], string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Nguồn gửi yêu cầu không hợp lệ." }, { status: 403 });
  }

  await requireAdmin();

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > r2UploadLimits.maxImageBytes + 64 * 1024) {
    return NextResponse.json({ error: "Ảnh vượt quá giới hạn 5 MB." }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Không đọc được tệp tải lên." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Vui lòng chọn một tệp ảnh." }, { status: 400 });
  }
  if (file.size > r2UploadLimits.maxImageBytes) {
    return NextResponse.json({ error: "Ảnh vượt quá giới hạn 5 MB." }, { status: 413 });
  }
  if (!r2UploadLimits.acceptedTypes.includes(file.type as (typeof r2UploadLimits.acceptedTypes)[number])) {
    return NextResponse.json({ error: "Chỉ chấp nhận JPEG, PNG, WebP hoặc GIF." }, { status: 415 });
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!matchesImageSignature(bytes, file.type)) {
      return NextResponse.json({ error: "Nội dung tệp không khớp với định dạng ảnh đã chọn." }, { status: 415 });
    }
    const config = getR2Config();
    const key = `products/${randomUUID()}.${fileExtensions[file.type as keyof typeof fileExtensions]}`;
    await getR2Client().send(new PutObjectCommand({
      Bucket: config.bucketName,
      Key: key,
      Body: bytes,
      ContentType: file.type,
      CacheControl: "public, max-age=31536000, immutable",
    }));
    return NextResponse.json({ url: getR2PublicUrl(key) }, { status: 201 });
  } catch (error) {
    console.error("Cloudflare R2 upload failed:", error);
    return NextResponse.json({ error: "Không thể tải ảnh lên Cloudflare R2. Hãy kiểm tra cấu hình server." }, { status: 503 });
  }
}

function matchesImageSignature(bytes: Buffer, contentType: string) {
  if (contentType === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (contentType === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (contentType === "image/gif") return bytes.subarray(0, 3).toString("ascii") === "GIF";
  if (contentType === "image/webp") return bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  return false;
}
