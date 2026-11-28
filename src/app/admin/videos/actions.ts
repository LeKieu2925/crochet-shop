"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { tutorialVideoMaxBytes, tutorialVideoMaxMb } from "@/lib/tutorial-video";
import type { AccountActionState } from "@/types/account";

const bucket = "tutorial-videos";
const topics = ["Thú bông", "Túi xách", "Hoa len", "Quần áo", "Phụ kiện"] as const;
const levels = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
const statuses = ["DRAFT", "PUBLISHED", "HIDDEN"] as const;
type VideoStatus = (typeof statuses)[number];
type VideoSource = "YOUTUBE" | "SUPABASE";

function value(form: FormData, name: string) { const item = form.get(name); return typeof item === "string" ? item.trim() : ""; }
function validUuid(input: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input); }
function youtubeVideoId(input: string) {
  try {
    const url = new URL(input);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    let id = "";
    if (url.hostname === "youtu.be") id = url.pathname.split("/")[1] ?? "";
    else if (url.hostname === "www.youtube-nocookie.com" && url.pathname.startsWith("/embed/")) id = url.pathname.split("/")[2] ?? "";
    else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
      if (url.pathname === "/watch") id = url.searchParams.get("v") ?? "";
      else if (["/embed/", "/shorts/"].some((prefix) => url.pathname.startsWith(prefix))) id = url.pathname.split("/")[2] ?? "";
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}
function finish(message: string): AccountActionState {
  revalidatePath("/admin/videos"); revalidatePath("/admin/lessons"); revalidatePath("/tutorials"); revalidatePath("/");
  return { kind: "success", message };
}

async function fileHasValidSignature(url: string, contentType: string) {
  const response = await fetch(url, {
    headers: { Range: "bytes=0-31" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok || !response.body) {
    await response.body?.cancel().catch(() => undefined);
    throw new Error(`Storage video read failed with HTTP ${response.status}`);
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (length < 32) {
      const { value: chunk, done } = await reader.read();
      if (done) break;
      chunks.push(chunk);
      length += chunk.byteLength;
    }
  } finally { await reader.cancel().catch(() => undefined); }
  const bytes = Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))).subarray(0, 32);
  if (contentType === "video/mp4") return bytes.subarray(4, 8).toString("ascii") === "ftyp";
  if (contentType === "video/webm") return bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  return false;
}

export async function saveTutorialVideoAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin();
  const id = value(form, "id"), title = value(form, "title"), description = value(form, "description");
  const topic = value(form, "topic"), level = value(form, "level"), status = value(form, "status");
  const source = value(form, "source_type"), videoUrl = value(form, "video_url");
  const storageKey = value(form, "storage_key");
  const durationInput = value(form, "duration_seconds"), duration = durationInput ? Number(durationInput) : null;
  if ((id && !validUuid(id)) || !title || title.length > 200 || description.length > 5000 || videoUrl.length > 2048 ||
    !topics.includes(topic as (typeof topics)[number]) || !levels.includes(level as (typeof levels)[number]) ||
    !statuses.includes(status as VideoStatus) || !["YOUTUBE", "SUPABASE"].includes(source) ||
    (duration !== null && (!Number.isSafeInteger(duration) || duration < 1 || duration > 86400))) {
    return { kind: "error", message: "Thông tin video không hợp lệ. Hãy kiểm tra tiêu đề, chủ đề, cấp độ, trạng thái và thời lượng." };
  }

  const isYoutube = source === "YOUTUBE";
  const youtubeId = isYoutube ? youtubeVideoId(videoUrl) : null;
  if (isYoutube && (!youtubeId || storageKey)) return { kind: "error", message: "Vui lòng nhập đường dẫn YouTube hợp lệ." };
  if (!isYoutube && (!storageKey || !/^tutorial-videos\/[0-9a-f-]{36}\.(mp4|webm)$/i.test(storageKey))) {
    return { kind: "error", message: "Tệp video Supabase Storage chưa được tải lên hoặc không hợp lệ." };
  }

  try {
    const db = createAdminClient();
    const storage = db.storage.from(bucket);
    const publicUrl = isYoutube ? null : storage.getPublicUrl(storageKey).data.publicUrl;
    if (publicUrl && videoUrl !== publicUrl) {
      return { kind: "error", message: "URL video không khớp với tệp đã tải lên Supabase Storage." };
    }
    const [folder, filename] = storageKey.split("/");
    const [previous, objectsResult] = await Promise.all([
      id ? db.from("tutorial_media").select("id, storage_key").eq("id", id).maybeSingle() : null,
      publicUrl ? storage.list(folder, { search: filename, limit: 10 }) : null,
    ]);

    let normalizedUrl = videoUrl;
    if (youtubeId) {
      normalizedUrl = `https://www.youtube-nocookie.com/embed/${youtubeId}`;
    } else if (publicUrl) {
      if (objectsResult?.error) throw objectsResult.error;
      const object = objectsResult?.data?.find((item) => item.name === filename);
      const size = Number(object?.metadata?.size);
      const contentType = object?.metadata?.mimetype;
      if (!object || !Number.isFinite(size) || size < 1 || size > tutorialVideoMaxBytes || !["video/mp4", "video/webm"].includes(String(contentType))) {
        return { kind: "error", message: `Tệp video không đúng định dạng MP4/WebM hoặc vượt giới hạn ${tutorialVideoMaxMb} MB.` };
      }
      if (!await fileHasValidSignature(publicUrl, String(contentType))) {
        return { kind: "error", message: "Nội dung tệp không đúng định dạng video MP4/WebM." };
      }
      normalizedUrl = publicUrl;
    }

    const record = {
      title, description: description || null, topic,
      level: level as (typeof levels)[number], source_type: source as VideoSource,
      video_url: normalizedUrl, storage_key: isYoutube ? null : storageKey,
      duration_seconds: duration,
      publication_status: status as VideoStatus,
    };
    if (previous?.error) throw previous.error;
    if (id && !previous?.data) return { kind: "error", message: "Không tìm thấy video cần chỉnh sửa." };
    const result = id
      ? await db.from("tutorial_media").update(record).eq("id", id).select("id, storage_key").maybeSingle()
      : await db.from("tutorial_media").insert(record).select("id, storage_key").single();
    if (result.error) throw result.error;
    if (!result.data) return { kind: "error", message: "Không tìm thấy video cần chỉnh sửa." };
    const oldKey = previous?.data?.storage_key;
    if (oldKey && oldKey !== result.data.storage_key) {
      const { error } = await db.storage.from(bucket).remove([oldKey]);
      if (error) console.error("Replaced tutorial video object cleanup failed:", error.message);
    }
    return finish(id ? "Đã cập nhật video hướng dẫn." : "Đã thêm video hướng dẫn.");
  } catch (error) {
    console.error("Tutorial video save failed:", error);
    return { kind: "error", message: "Không thể lưu video. Kiểm tra migration, dữ liệu và cấu hình Supabase Storage." };
  }
}

export async function deleteTutorialVideoAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin();
  const id = value(form, "id");
  if (!validUuid(id)) return { kind: "error", message: "Mã video không hợp lệ." };
  try {
    const db = createAdminClient();
    const { data: video, error: readError } = await db.from("tutorial_media").select("id, storage_key").eq("id", id).maybeSingle();
    if (readError) throw readError;
    if (!video) return { kind: "error", message: "Không tìm thấy video." };
    const { error } = await db.from("tutorial_media").delete().eq("id", id);
    if (error) throw error;
    if (video.storage_key) {
      const { error: storageError } = await db.storage.from(bucket).remove([video.storage_key]);
      if (storageError) {
        console.error("Deleted tutorial video object cleanup failed:", storageError.message);
        return finish("Đã xóa video khỏi website; tệp Supabase Storage cần được dọn thủ công.");
      }
    }
    return finish("Đã xóa video hướng dẫn.");
  } catch (error) {
    console.error("Tutorial video delete failed:", error);
    return { kind: "error", message: "Không thể xóa video. Hãy tải lại trang và thử lại." };
  }
}
