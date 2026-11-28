"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { readTutorialNotes } from "@/lib/tutorial-notes";
import type { AccountActionState } from "@/types/account";
import type { Json } from "@/types/database.types";
import { changeAdminOrderStatus, changeAdminPaymentStatus, orderStatuses, paymentStatuses, updateAdminUserProfile } from "@/services/admin.service";

function value(form: FormData, key: string) { const item = form.get(key); return typeof item === "string" ? item.trim() : ""; }
function isUuid(input: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input); }
function slugify(input: string) { return input.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u0111\u0110]/g, "d").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function jsonValue(input: string): Json | null { if (!input) return null; return JSON.parse(input) as Json; }
function isUrl(input: string) { if (!input) return true; try { const url = new URL(input); return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password; } catch { return false; } }
function done(message: string): AccountActionState { revalidatePath("/admin", "layout"); revalidatePath("/", "page"); revalidatePath("/products", "page"); return { kind: "success", message }; }
function failed(error: unknown): AccountActionState { console.error("Admin action failed:", error); return { kind: "error", message: "Không thể lưu thay đổi. Hãy kiểm tra dữ liệu và cấu hình quyền server." }; }

export async function saveCategoryAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin();
  const id = value(form, "id"), name = value(form, "name"), slug = slugify(value(form, "slug") || name), description = value(form, "description"), image = value(form, "image_url");
  if ((id && !isUuid(id)) || !name || name.length > 100 || !slug || slug.length > 120 || description.length > 5000 || !isUrl(image)) return { kind: "error", message: "Thông tin danh mục không hợp lệ." };
  try {
    const db = createAdminClient();
    const slugQuery = db.from("categories").select("id").eq("slug", slug);
    const { data: existingSlug, error: slugError } = id
      ? await slugQuery.neq("id", id).maybeSingle()
      : await slugQuery.maybeSingle();
    if (slugError) throw slugError;
    if (existingSlug) return { kind: "error", message: "Slug này đã được sử dụng. Hãy đổi tên hoặc nhập slug khác." };
    const record = { name, slug, description: description || null, image_url: image || null };
    const result = id ? await db.from("categories").update(record).eq("id", id).select("id").maybeSingle() : await db.from("categories").insert(record).select("id").single();
    const { data, error } = result;
    if (error?.code === "23505") return { kind: "error", message: "Slug này đã được sử dụng. Hãy nhập slug khác." };
    if (error) throw error;
    if (!data) return { kind: "error", message: "Không tìm thấy danh mục cần cập nhật." };
    return done(id ? "Đã cập nhật danh mục." : "Đã tạo danh mục.");
  } catch (error) { return failed(error); }
}

export async function deleteCategoryAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin();
  const id = value(form, "id");
  if (!isUuid(id)) return { kind: "error", message: "Mã danh mục không hợp lệ." };

  try {
    const db = createAdminClient();
    const { count, error: countError } = await db.from("products").select("id", { count: "exact", head: true }).eq("category_id", id);
    if (countError) throw countError;
    if ((count ?? 0) > 0) return { kind: "error", message: "Không thể xóa danh mục đang chứa sản phẩm. Hãy chuyển sản phẩm sang danh mục khác trước." };

    const { data, error } = await db.from("categories").delete().eq("id", id).select("id").maybeSingle();
    if (error?.code === "23503") return { kind: "error", message: "Danh mục đang được dữ liệu khác tham chiếu nên không thể xóa." };
    if (error) throw error;
    if (!data) return { kind: "error", message: "Không tìm thấy danh mục cần xóa." };
    return done("Đã xóa danh mục.");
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

const tutorialStatuses = ["DRAFT", "PUBLISHED", "HIDDEN"] as const;

export async function saveTutorialAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin();
  const id = value(form, "id"), title = value(form, "title");
  const description = value(form, "description");
  const thumbnail = value(form, "thumbnail_url");
  const topic = value(form, "topic");
  const materialsText = value(form, "materials_text");
  const chartText = value(form, "chart_text");
  if (materialsText.length > 5000 || chartText.length > 20000) {
    return { kind: "error", message: "Nguyên liệu tối đa 5.000 ký tự và Chart len tối đa 20.000 ký tự." };
  }
  if ((id && !isUuid(id)) || !title || title.length > 200 || description.length > 5000 ||
    !topic || topic.length > 100 || !isUrl(thumbnail)) {
    return { kind: "error", message: "Hãy kiểm tra tên, mô tả, phân loại và hình ảnh của bài hướng dẫn." };
  }

  let steps: Array<{ title: string; content: string; imageUrl: string | null }>;
  try {
    const rawSteps = jsonValue(value(form, "steps_json"));
    if (!Array.isArray(rawSteps)) throw new Error("Invalid steps");
    if (rawSteps.length > 100 || rawSteps.some((step) => !step || Array.isArray(step) || typeof step !== "object")) throw new Error("Invalid steps");
    steps = rawSteps.map((entry) => {
      const step = entry as Record<string, unknown>;
      const stepTitle = typeof step.title === "string" ? step.title.trim() : "";
      const stepContent = typeof step.content === "string" ? step.content.trim() : "";
      const imageUrl = typeof step.imageUrl === "string" ? step.imageUrl.trim() : "";
      if (stepTitle.length > 160 || stepContent.length > 5000 || !isUrl(imageUrl)) throw new Error("Invalid step");
      return { title: stepTitle, content: stepContent, imageUrl: imageUrl || null };
    });
  } catch {
    return { kind: "error", message: "Các bước thực hiện chưa hợp lệ." };
  }

  try {
    const db = createAdminClient();
    const record = { title, description: description || null, thumbnail_url: thumbnail || null, topic, steps };
    let result;
    if (id) {
      const { data: lesson, error } = await db.from("lessons").select("materials").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!lesson) return { kind: "error", message: "Không tìm thấy bài hướng dẫn cần chỉnh sửa." };
      const notes = readTutorialNotes(lesson.materials);
      const materials = form.has("materials_text") || form.has("chart_text") ? {
        ...notes,
        materialsText: form.has("materials_text") ? materialsText : notes.materialsText,
        chartText: form.has("chart_text") ? chartText : notes.chartText,
      } : lesson.materials;
      result = await db.from("lessons").update({ ...record, materials }).eq("id", id).select("id").maybeSingle();
    } else {
      const slug = slugify(title) || `bai-huong-dan-${randomUUID()}`;
      const materials = materialsText || chartText ? { materialsText, chartText } : null;
      const insert = (candidate: string) => db.from("lessons").insert({ ...record, materials, slug: candidate, level: "BEGINNER" }).select("id").single();
      result = await insert(slug);
      if (result.error?.code === "23505") result = await insert(`${slug}-${randomUUID().slice(0, 8)}`);
    }
    if (result.error) throw result.error;
    if (!result.data) return { kind: "error", message: "Không tìm thấy bài hướng dẫn cần chỉnh sửa." };
    revalidatePath("/admin/lessons"); revalidatePath("/tutorials"); revalidatePath("/", "page");
    return { kind: "success", message: id ? "Đã cập nhật bài hướng dẫn." : "Đã tạo bản nháp. Chọn Xuất bản trong danh sách để hiển thị bài." };
  } catch (error) { return failed(error); }
}

export async function setTutorialStatusAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin();
  const id = value(form, "id"), status = value(form, "status");
  if (!isUuid(id) || !tutorialStatuses.includes(status as (typeof tutorialStatuses)[number])) return { kind: "error", message: "Trạng thái bài hướng dẫn không hợp lệ." };
  try {
    const { data, error } = await createAdminClient().from("lessons").update({ publication_status: status as (typeof tutorialStatuses)[number], is_published: status === "PUBLISHED" }).eq("id", id).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return { kind: "error", message: "Không tìm thấy bài hướng dẫn." };
    revalidatePath("/admin/lessons"); revalidatePath("/tutorials"); revalidatePath("/", "page");
    return { kind: "success", message: status === "HIDDEN" ? "Đã ẩn bài; dữ liệu và bình luận vẫn được giữ." : status === "PUBLISHED" ? "Đã xuất bản bài hướng dẫn." : "Đã chuyển bài về bản nháp." };
  } catch (error) { return failed(error); }
}

export async function setContentPublishedAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin(); const kind = value(form, "kind"), id = value(form, "id"), published = value(form, "published") === "true";
  if (!isUuid(id) || !["lesson", "chart"].includes(kind)) return { kind: "error", message: "Nội dung không hợp lệ." };
  try { const db = createAdminClient(); const result = kind === "lesson" ? await db.from("lessons").update({ is_published: published }).eq("id", id).select("id").maybeSingle() : await db.from("charts").update({ is_published: published }).eq("id", id).select("id").maybeSingle(); if (result.error) throw result.error; if (!result.data) return { kind: "error", message: "Không tìm thấy nội dung." }; return done(published ? "Đã xuất bản." : "Đã ẩn; nội dung được giữ lại."); } catch (error) { return failed(error); }
}

export async function updateOrderStatusAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  const { user } = await requireAdmin(); const id = value(form, "id"), status = value(form, "status");
  if (!isUuid(id) || !orderStatuses.includes(status as (typeof orderStatuses)[number])) return { kind: "error", message: "Trạng thái đơn hàng không hợp lệ." };
  try {
    const result = await changeAdminOrderStatus(id, status as (typeof orderStatuses)[number], user.id);
    if (result.error) return { kind: "error", message: result.error };
    revalidatePath("/admin", "layout");
    revalidatePath("/account");
    revalidatePath("/account/orders");
    revalidatePath(`/account/orders/${id}`);
    if (status === "CANCELLED") {
      revalidatePath("/");
      revalidatePath("/products");
      revalidatePath("/products/[slug]", "page");
    }
    return null;
  } catch (error) {
    if (error instanceof Error && error.message.includes("cần kiểm tra tồn kho thủ công")) return { kind: "error", message: error.message };
    return failed(error);
  }
}

export async function updateOrderPaymentStatusAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  const { user } = await requireAdmin(); const id = value(form, "id"), status = value(form, "payment_status");
  if (!isUuid(id) || !paymentStatuses.includes(status as (typeof paymentStatuses)[number])) return { kind: "error", message: "Trạng thái thanh toán không hợp lệ." };
  try {
    const result = await changeAdminPaymentStatus(id, status as (typeof paymentStatuses)[number], user.id);
    if (result.error) return { kind: "error", message: result.error };
    revalidatePath("/account/orders");
    revalidatePath(`/account/orders/${id}`);
    return done(result.changed ? "Đã cập nhật trạng thái thanh toán." : "Đơn hàng đã ở trạng thái thanh toán này.");
  } catch (error) { return failed(error); }
}

export async function updateAdminUserAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  const { user } = await requireAdmin();
  const id = value(form, "id"), name = value(form, "full_name"), phone = value(form, "phone");
  const avatar = value(form, "avatar_url"), address = value(form, "default_address");
  const role = value(form, "role"), activeValue = value(form, "is_active");
  if (!isUuid(id) || !name || name.length > 100 || phone.length > 20 || address.length > 1000 || !isUrl(avatar) || !["USER", "ADMIN"].includes(role) || !["true", "false"].includes(activeValue)) {
    return { kind: "error", message: "Thông tin tài khoản không hợp lệ." };
  }
  try {
    const db = createAdminClient();
    const { data: target, error: targetError } = await db.from("user_profiles").select("id, role, is_active").eq("id", id).maybeSingle();
    if (targetError) throw targetError;
    if (!target) return { kind: "error", message: "Không tìm thấy tài khoản." };
    if (id === user.id && (role !== target.role || activeValue !== "true")) {
      return { kind: "error", message: "Không thể tự khóa hoặc tự thay đổi quyền của tài khoản đang đăng nhập." };
    }

    let authBanChanged = false;
    let restoreBanDuration = "none";
    if (target.is_active !== (activeValue === "true")) {
      const { data: authResult, error: authReadError } = await db.auth.admin.getUserById(id);
      if (authReadError || !authResult.user) throw new Error("Không thể xác minh tài khoản Supabase Auth.");
      const bannedUntil = authResult.user.banned_until ? new Date(authResult.user.banned_until).getTime() : 0;
      if (bannedUntil > Date.now()) restoreBanDuration = `${Math.ceil((bannedUntil - Date.now()) / 1000)}s`;
      const { error: banError } = await db.auth.admin.updateUserById(id, {
        ban_duration: activeValue === "false" ? "876000h" : "none",
      });
      if (banError) throw new Error("Không thể cập nhật trạng thái đăng nhập Supabase Auth.");
      authBanChanged = true;
    }

    const result = await updateAdminUserProfile({
      userId: id, actorId: user.id, fullName: name, phone: phone || null,
      avatarUrl: avatar || null, defaultAddress: address || null,
      role: role as "USER" | "ADMIN", active: activeValue === "true",
    });
    if (result.error) {
      if (authBanChanged) {
        const { error: restoreError } = await db.auth.admin.updateUserById(id, { ban_duration: restoreBanDuration });
        if (restoreError) {
          console.error("Could not restore Supabase Auth ban after profile update failure:", id, restoreError.message);
          return { kind: "error", message: `${result.error} Trạng thái Auth chưa khôi phục được; cần kiểm tra tài khoản này trong Supabase Auth.` };
        }
      }
      return { kind: "error", message: result.error };
    }
    return done("Đã cập nhật tài khoản người dùng.");
  } catch (error) { return failed(error); }
}
