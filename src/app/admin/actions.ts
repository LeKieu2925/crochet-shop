"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AccountActionState } from "@/types/account";
import type { Json } from "@/types/database.types";
import { changeAdminOrderStatus, orderStatuses } from "@/services/admin.service";

function value(form: FormData, key: string) { const item = form.get(key); return typeof item === "string" ? item.trim() : ""; }
function isUuid(input: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input); }
function slugify(input: string) { return input.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function jsonValue(input: string): Json | null { if (!input) return null; return JSON.parse(input) as Json; }
function isUrl(input: string) { if (!input) return true; try { const url = new URL(input); return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password; } catch { return false; } }
function parseVietnamDate(input: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input)) return null;
  const date = new Date(`${input}:00+07:00`);
  if (Number.isNaN(date.getTime())) return null;
  const roundTrip = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date).replace(" ", "T");
  return roundTrip === input ? date : null;
}
function done(message: string): AccountActionState { revalidatePath("/admin", "layout"); revalidatePath("/", "page"); revalidatePath("/products", "page"); return { kind: "success", message }; }
function failed(error: unknown): AccountActionState { console.error("Admin action failed:", error); return { kind: "error", message: "Không thể lưu thay đổi. Hãy kiểm tra dữ liệu và cấu hình quyền server." }; }

export async function saveCategoryAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin();
  const id = value(form, "id"), name = value(form, "name"), slug = slugify(value(form, "slug") || name), description = value(form, "description"), image = value(form, "image_url");
  if ((id && !isUuid(id)) || !name || name.length > 100 || !slug || slug.length > 120 || description.length > 5000 || !isUrl(image)) return { kind: "error", message: "Thông tin danh mục không hợp lệ." };
  try {
    const db = createAdminClient();
    const record = { name, slug, description: description || null, image_url: image || null };
    const result = id ? await db.from("categories").update(record).eq("id", id).select("id").maybeSingle() : await db.from("categories").insert(record).select("id").single();
    const { data, error } = result;
    if (error) throw error;
    if (!data) return { kind: "error", message: "Không tìm thấy danh mục cần cập nhật." };
    return done(id ? "Đã cập nhật danh mục." : "Đã tạo danh mục.");
  } catch (error) { return failed(error); }
}

export async function setCategoryActiveAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin(); const id = value(form, "id"), active = value(form, "active") === "true";
  if (!isUuid(id)) return { kind: "error", message: "Mã danh mục không hợp lệ." };
  try { const { data, error } = await createAdminClient().from("categories").update({ is_active: active }).eq("id", id).select("id").maybeSingle(); if (error) throw error; if (!data) return { kind: "error", message: "Không tìm thấy danh mục." }; return done(active ? "Đã kích hoạt danh mục." : "Đã ngừng danh mục; dữ liệu được giữ lại."); } catch (error) { return failed(error); }
}

export async function saveLearningContentAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin();
  const kind = value(form, "kind"), id = value(form, "id"), title = value(form, "title"), slug = slugify(value(form, "slug") || title);
  const description = value(form, "description"), video = value(form, "video_url"), level = value(form, "level");
  if (!(["lesson", "chart"] as const).includes(kind as "lesson" | "chart") || (id && !isUuid(id)) || !title || title.length > 200 || !slug || slug.length > 220 || description.length > 5000 || !isUrl(video) || !["BEGINNER", "INTERMEDIATE", "ADVANCED"].includes(level)) return { kind: "error", message: "Thông tin nội dung không hợp lệ." };
  try {
    const db = createAdminClient();
    if (kind === "lesson") {
      const materials = jsonValue(value(form, "materials")); const steps = jsonValue(value(form, "steps")) ?? [];
      if (!Array.isArray(steps)) return { kind: "error", message: "Các bước phải là JSON dạng mảng." };
      const data = { title, slug, description: description || null, content: value(form, "content") || null, topic: value(form, "topic") || null, thumbnail_url: value(form, "image_url") || null, video_url: video || null, level: level as "BEGINNER" | "INTERMEDIATE" | "ADVANCED", materials, steps: steps as Json[], is_published: value(form, "published") === "on" };
      const result = id ? await db.from("lessons").update(data).eq("id", id).select("id").maybeSingle() : await db.from("lessons").insert(data).select("id").single(); if (result.error) throw result.error; if (!result.data) return { kind: "error", message: "Không tìm thấy bài hướng dẫn cần cập nhật." };
    } else {
      const materials = jsonValue(value(form, "materials")), symbols = jsonValue(value(form, "symbols")), instructions = jsonValue(value(form, "steps"));
      const image = value(form, "image_url"), theme = value(form, "topic");
      if (!isUrl(image) || !image || !theme || theme.length > 100) return { kind: "error", message: "Chart cần URL ảnh và chủ đề hợp lệ." };
      const data = { title, slug, description: description || null, image_url: image, video_url: video || null, theme, level: level as "BEGINNER" | "INTERMEDIATE" | "ADVANCED", materials, symbols, instructions, is_published: value(form, "published") === "on" };
      const result = id ? await db.from("charts").update(data).eq("id", id).select("id").maybeSingle() : await db.from("charts").insert(data).select("id").single(); if (result.error) throw result.error; if (!result.data) return { kind: "error", message: "Không tìm thấy Chart cần cập nhật." };
    }
    return done(id ? "Đã cập nhật nội dung." : "Đã tạo nội dung.");
  } catch (error) { return failed(error); }
}

export async function setContentPublishedAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin(); const kind = value(form, "kind"), id = value(form, "id"), published = value(form, "published") === "true";
  if (!isUuid(id) || !["lesson", "chart"].includes(kind)) return { kind: "error", message: "Nội dung không hợp lệ." };
  try { const db = createAdminClient(); const result = kind === "lesson" ? await db.from("lessons").update({ is_published: published }).eq("id", id).select("id").maybeSingle() : await db.from("charts").update({ is_published: published }).eq("id", id).select("id").maybeSingle(); if (result.error) throw result.error; if (!result.data) return { kind: "error", message: "Không tìm thấy nội dung." }; return done(published ? "Đã xuất bản." : "Đã ẩn; nội dung được giữ lại."); } catch (error) { return failed(error); }
}

export async function updateOrderStatusAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin(); const id = value(form, "id"), status = value(form, "status");
  if (!isUuid(id) || !orderStatuses.includes(status as (typeof orderStatuses)[number])) return { kind: "error", message: "Trạng thái đơn hàng không hợp lệ." };
  try {
    const result = await changeAdminOrderStatus(id, status as (typeof orderStatuses)[number]);
    if (result.error) return { kind: "error", message: result.error };
    return done("Đã cập nhật trạng thái đơn hàng.");
  } catch (error) {
    if (error instanceof Error && error.message.includes("cần kiểm tra tồn kho thủ công")) return { kind: "error", message: error.message };
    return failed(error);
  }
}

export async function setUserActiveAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  const { user } = await requireAdmin(); const id = value(form, "id"), active = value(form, "active") === "true";
  if (!isUuid(id) || id === user.id && !active) return { kind: "error", message: "Không thể vô hiệu hóa tài khoản Admin đang sử dụng." };
  try {
    const db = createAdminClient();
    const { data: target, error: targetError } = await db.from("user_profiles").select("id, role").eq("id", id).maybeSingle(); if (targetError) throw targetError;
    if (!target) return { kind: "error", message: "Không tìm thấy tài khoản." };
    if (!active && target.role === "ADMIN") return { kind: "error", message: "Không thể vô hiệu hóa Admin từ màn hình này." };
    const { data, error } = await db.from("user_profiles").update({ is_active: active }).eq("id", id).select("id").maybeSingle(); if (error) throw error; if (!data) return { kind: "error", message: "Tài khoản đã thay đổi ở nơi khác. Hãy tải lại trang." }; return done(active ? "Đã kích hoạt tài khoản." : "Đã vô hiệu hóa tài khoản.");
  } catch (error) { return failed(error); }
}

export async function savePromotionAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin(); const id = value(form, "id"), code = value(form, "code").toUpperCase(), name = value(form, "name"), type = value(form, "discount_type");
  const amount = Number(value(form, "discount_value")), minimum = Number(value(form, "minimum_order_amount") || 0), maximumText = value(form, "maximum_discount_amount"), maximum = maximumText ? Number(maximumText) : null;
  const limitText = value(form, "usage_limit"), limit = limitText ? Number(limitText) : null, starts = value(form, "starts_at"), ends = value(form, "ends_at");
  const startDate = parseVietnamDate(starts), endDate = parseVietnamDate(ends);
  if ((id && !isUuid(id)) || !/^[A-Z0-9_-]{2,40}$/.test(code) || !name || name.length > 150 || !["PERCENTAGE", "FIXED_AMOUNT"].includes(type) || !Number.isFinite(amount) || amount <= 0 || type === "PERCENTAGE" && amount > 100 || !Number.isFinite(minimum) || minimum < 0 || maximum !== null && (!Number.isFinite(maximum) || maximum < 0) || limit !== null && (!Number.isSafeInteger(limit) || limit < 0) || !startDate || !endDate || endDate <= startDate) return { kind: "error", message: "Thông tin khuyến mãi không hợp lệ." };
  try {
    const data = { code, name, description: value(form, "description") || null, discount_type: type as "PERCENTAGE" | "FIXED_AMOUNT", discount_value: amount, minimum_order_amount: minimum, maximum_discount_amount: maximum, usage_limit: limit, starts_at: startDate.toISOString(), ends_at: endDate.toISOString(), is_active: value(form, "active") === "on" };
    const db = createAdminClient(); const result = id ? await db.from("promotions").update(data).eq("id", id).select("id").maybeSingle() : await db.from("promotions").insert(data).select("id").single(); if (result.error) throw result.error; if (!result.data) return { kind: "error", message: "Không tìm thấy chương trình khuyến mãi." };
    return done(id ? "Đã cập nhật khuyến mãi." : "Đã tạo khuyến mãi.");
  } catch (error) { return failed(error); }
}

export async function setPromotionActiveAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin(); const id = value(form, "id"), active = value(form, "active") === "true"; if (!isUuid(id)) return { kind: "error", message: "Mã khuyến mãi không hợp lệ." };
  try { const { data, error } = await createAdminClient().from("promotions").update({ is_active: active }).eq("id", id).select("id").maybeSingle(); if (error) throw error; if (!data) return { kind: "error", message: "Không tìm thấy mã khuyến mãi." }; return done(active ? "Đã kích hoạt mã." : "Đã ngừng mã; dữ liệu được giữ lại."); } catch (error) { return failed(error); }
}
