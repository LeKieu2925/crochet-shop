"use server";

import { randomUUID } from "node:crypto";
import { formatChartText } from "@/lib/chart-text";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AccountActionState } from "@/types/account";
import type { Json } from "@/types/database.types";

const imageBucket = "chart-images";
const pdfBucket = "chart-documents";
const imageLimit = 10 * 1024 * 1024;
type GalleryImage = { image_url: string; storage_path: string | null; alt_text: string; sort_order: number };

function field(form: FormData, name: string) { const value = form.get(name); return typeof value === "string" ? value.trim() : ""; }
function uuid(value: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
function webUrl(value: string) { try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password; } catch { return false; } }
function slugify(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

async function validateStorageFile(db: ReturnType<typeof createAdminClient>, bucket: string, path: string, url: string, limit: number, types: string[]) {
  const { data: publicData } = db.storage.from(bucket).getPublicUrl(path);
  if (url !== publicData.publicUrl) return false;
  const folder = path.slice(0, path.lastIndexOf("/"));
  const filename = path.slice(path.lastIndexOf("/") + 1);
  const { data, error } = await db.storage.from(bucket).list(folder, { search: filename, limit: 10 });
  if (error) throw error;
  const file = data?.find((item) => item.name === filename);
  const size = Number(file?.metadata?.size);
  const type = String(file?.metadata?.mimetype ?? "");
  return Boolean(file && Number.isFinite(size) && size > 0 && size <= limit && types.includes(type));
}

async function hasValidSignature(url: string, type: string) {
  const response = await fetch(url, { headers: { Range: "bytes=0-15" }, cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!response.ok || !response.body) return false;
  const reader = response.body.getReader();
  let bytes = new Uint8Array();
  try {
    while (bytes.length < 16) {
      const { value, done } = await reader.read();
      if (done) break;
      const next = new Uint8Array(Math.min(16, bytes.length + value.length));
      next.set(bytes); next.set(value.subarray(0, next.length - bytes.length), bytes.length); bytes = next;
    }
  } finally { await reader.cancel().catch(() => undefined); }
  if (type === "image/png") return bytes.subarray(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  if (type === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (type === "image/gif") return ["GIF87a", "GIF89a"].includes(new TextDecoder().decode(bytes.subarray(0, 6)));
  if (type === "image/webp") return new TextDecoder().decode(bytes.subarray(0, 4)) === "RIFF" && new TextDecoder().decode(bytes.subarray(8, 12)) === "WEBP";
  return false;
}

export async function saveChartAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  const { user } = await requireAdmin();
  const id = field(form, "id");
  const title = field(form, "title");
  const materialsText = field(form, "materials");
  const chartText = field(form, "instructions");
  const path = field(form, "image_path");
  const url = field(form, "image_url");
  if ((id && !uuid(id)) || !title || title.length > 200) {
    return { kind: "error", message: "Nhập tên chart từ 1 đến 200 ký tự." };
  }
  if (materialsText.length > 10000 || chartText.length > 30000) {
    return { kind: "error", message: "Nguyên liệu tối đa 10.000 ký tự và nội dung chart tối đa 30.000 ký tự." };
  }
  const imageMatch = /^charts\/([0-9a-f-]{36})\.(jpg|png|webp|gif)$/i.exec(path);
  if ((!id || path || url) && (!imageMatch || !webUrl(url))) {
    return { kind: "error", message: "Hãy tải hình ảnh chart hợp lệ trước khi lưu." };
  }

  try {
    const db = createAdminClient();
    const previous = id ? await db.from("charts").select("*").eq("id", id).maybeSingle() : null;
    if (previous?.error) throw previous.error;
    const chart = previous?.data;
    if (id && !chart) return { kind: "error", message: "Không tìm thấy chart cần chỉnh sửa." };
    const materials = chart && materialsText === formatChartText(chart.materials).trim() ? chart.materials : materialsText || null;
    const instructions = chart && chartText === formatChartText(chart.instructions).trim() ? chart.instructions : chartText || null;

    if (!imageMatch) {
      const { data, error } = await db.from("charts").update({ title, materials, instructions }).eq("id", id).select("id").maybeSingle();
      if (error) throw error;
      if (!data) return { kind: "error", message: "Không tìm thấy chart cần chỉnh sửa." };
    } else {
      const ext = imageMatch[2].toLowerCase();
      const type = ext === "jpg" ? "image/jpeg" : "image/" + ext;
      if (!await validateStorageFile(db, imageBucket, path, url, imageLimit, [type]) || !await hasValidSignature(url, type)) {
        return { kind: "error", message: "Tệp ảnh không đúng định dạng hoặc vượt giới hạn 10 MB." };
      }
      const [gallery, links] = chart ? await Promise.all([
        db.from("chart_images").select("image_url, storage_path, alt_text, sort_order").eq("chart_id", id).order("sort_order"),
        db.from("lesson_chart_links").select("lesson_id").eq("chart_id", id),
      ]) : [null, null];
      if (gallery?.error || links?.error) throw gallery?.error ?? links?.error;
      const images: GalleryImage[] = [
        { image_url: url, storage_path: path, alt_text: title, sort_order: 0 },
        ...(gallery?.data ?? []).slice(1).map((image, index) => ({ ...image, alt_text: image.alt_text ?? title, sort_order: index + 1 })),
      ];
      const slug = chart?.slug ?? (slugify(title) || "chart-" + randomUUID());
      const save = (candidate: string) => db.rpc("admin_save_chart", {
        p_chart_id: id || null, p_actor_id: user.id, p_title: title, p_slug: candidate,
        p_description: chart?.description ?? null, p_image_url: url, p_video_url: chart?.video_url ?? null,
        p_theme: chart?.theme ?? "Phụ kiện", p_level: chart?.level ?? "BEGINNER",
        p_materials: materials, p_symbols: chart?.symbols ?? null, p_instructions: instructions,
        p_source: chart?.source ?? null, p_author: chart?.author ?? null, p_pdf_url: chart?.pdf_url ?? null,
        p_pdf_storage_path: chart?.pdf_storage_path ?? null, p_ai_notes: chart?.ai_notes ?? null,
        p_tutorial_media_id: chart?.tutorial_media_id ?? null, p_is_published: chart?.is_published ?? false,
        p_lesson_ids: (links?.data ?? []).map((link) => link.lesson_id), p_images: images as unknown as Json,
      });
      let result = await save(slug);
      if (!id && result.error?.code === "23505") result = await save(slug + "-" + randomUUID().slice(0, 8));
      if (result.error) throw result.error;
      if (!result.data) throw new Error("Chart save returned no id.");
    }
    revalidateChartPaths();
    return { kind: "success", message: id ? "Đã cập nhật chart." : "Đã lưu bản nháp. Chọn Xuất bản trong danh sách để hiển thị chart." };
  } catch (error) {
    console.error("Chart save failed:", error);
    return { kind: "error", message: "Không thể lưu chart. Vui lòng thử lại." };
  }
}

export async function setChartPublishedAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin();
  const id = field(form, "id");
  const published = field(form, "published");
  if (!uuid(id) || !["true", "false"].includes(published)) return { kind: "error", message: "Trạng thái chart không hợp lệ." };
  try {
    const db = createAdminClient();
    if (published === "true") {
      const { data: chart, error } = await db.from("charts").select("tutorial_media_id").eq("id", id).maybeSingle();
      if (error) throw error;
      if (chart?.tutorial_media_id) {
        const { data: video, error: videoError } = await db.from("tutorial_media").select("publication_status, lesson_id").eq("id", chart.tutorial_media_id).maybeSingle();
        if (videoError) throw videoError;
        if (video?.publication_status !== "PUBLISHED") return { kind: "error", message: "Hãy xuất bản video đã liên kết trước khi xuất bản chart." };
        if (video.lesson_id) {
          const { data: lesson, error: lessonError } = await db.from("lessons").select("is_published").eq("id", video.lesson_id).maybeSingle();
          if (lessonError) throw lessonError;
          if (!lesson?.is_published) return { kind: "error", message: "Hãy xuất bản bài hướng dẫn của video đã liên kết trước khi xuất bản chart." };
        }
      }
    }
    const { data, error } = await db.from("charts").update({ is_published: published === "true" }).eq("id", id).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return { kind: "error", message: "Không tìm thấy chart." };
    revalidateChartPaths();
    return { kind: "success", message: published === "true" ? "Đã xuất bản chart." : "Đã ẩn chart." };
  } catch (error) {
    console.error("Chart publication failed:", error);
    return { kind: "error", message: "Không thể đổi trạng thái chart. Vui lòng thử lại." };
  }
}

export async function deleteChartAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin();
  const id = field(form, "id");
  if (!uuid(id)) return { kind: "error", message: "Mã chart không hợp lệ." };
  const db = createAdminClient();
  try {
    const [{ data: chart, error: chartError }, { data: images, error: imageError }] = await Promise.all([
      db.from("charts").select("id, pdf_storage_path").eq("id", id).maybeSingle(),
      db.from("chart_images").select("storage_path").eq("chart_id", id),
    ]);
    if (chartError || imageError) throw chartError ?? imageError;
    if (!chart) return { kind: "error", message: "Không tìm thấy chart." };
    const { error } = await db.from("charts").delete().eq("id", id);
    if (error) throw error;
    const imagePaths = (images ?? []).flatMap((image) => image.storage_path ? [image.storage_path] : []);
    if (imagePaths.length) await db.storage.from(imageBucket).remove(imagePaths);
    if (chart.pdf_storage_path) await db.storage.from(pdfBucket).remove([chart.pdf_storage_path]);
    revalidateChartPaths();
    return { kind: "success", message: "Đã xóa chart và các liên kết yêu thích/bài học liên quan." };
  } catch (error) {
    console.error("Chart delete failed:", error);
    return { kind: "error", message: "Không thể xóa chart. Hãy tải lại trang và thử lại." };
  }
}

function revalidateChartPaths() { revalidatePath("/admin/charts"); revalidatePath("/charts"); revalidatePath("/"); revalidatePath("/tutorials", "page"); }
