"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AccountActionState } from "@/types/account";
import type { Database } from "@/types/database.types";

function text(form: FormData, key: string) { const item = form.get(key); return typeof item === "string" ? item.trim() : ""; }
function uuid(value: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
function date(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const result = new Date(`${value}:00+07:00`);
  const roundTrip = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(result).replace(" ", "T");
  return Number.isNaN(result.getTime()) || roundTrip !== value ? null : result;
}
function parseIds(value: string): string[] | null {
  try {
    const ids: unknown = JSON.parse(value || "[]");
    return Array.isArray(ids) && ids.length <= 1000 && ids.every((id) => typeof id === "string" && uuid(id)) && new Set(ids).size === ids.length ? ids : null;
  } catch { return null; }
}
function resultMessage(message: string) {
  if (message.includes("COUPON_CODE_EXISTS") || message.includes("23505")) return "Mã giảm giá đã tồn tại.";
  if (message.includes("COUPON_LIMIT_BELOW_USAGE")) return "Giới hạn tổng lượt dùng không thể thấp hơn số lượt đã sử dụng.";
  if (message.includes("COUPON_NOT_FOUND")) return "Không tìm thấy chương trình cần chỉnh sửa.";
  if (message.includes("COUPON_SCOPE_ITEM_NOT_FOUND")) return "Danh mục hoặc sản phẩm áp dụng không còn tồn tại.";
  if (message.includes("ADMIN_ACTOR_REQUIRED")) return "Phiên Admin không còn hợp lệ. Hãy đăng nhập lại.";
  return "Không thể lưu khuyến mãi. Hãy kiểm tra dữ liệu và cấu hình CSDL.";
}
function refresh() { revalidatePath("/admin/promotions"); revalidatePath("/"); revalidatePath("/cart"); revalidatePath("/checkout"); }

export async function saveCouponAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  const { user } = await requireAdmin();
  const id = text(form, "id"), code = text(form, "code").toUpperCase(), name = text(form, "name");
  const description = text(form, "description"), type = text(form, "discount_type"), scope = text(form, "application_scope");
  const amount = Number(text(form, "discount_value")), minimum = Number(text(form, "minimum_order_amount") || 0);
  const maximumText = text(form, "maximum_discount_amount"), maximum = maximumText ? Number(maximumText) : null;
  const limitText = text(form, "usage_limit"), limit = limitText ? Number(limitText) : null;
  const customerLimitText = text(form, "per_customer_limit"), customerLimit = customerLimitText ? Number(customerLimitText) : null;
  const startsAt = date(text(form, "starts_at")), endsAt = date(text(form, "ends_at"));
  const categoryIds = parseIds(text(form, "category_ids")), productIds = parseIds(text(form, "product_ids"));
  const allowedTypes = ["PERCENTAGE", "FIXED_AMOUNT"];
  const allowedScopes = ["ALL", "CATEGORIES", "PRODUCTS"];
  if ((id && !uuid(id)) || !/^[A-Z0-9_-]{2,40}$/.test(code) || !name || name.length > 150 || description.length > 5000 ||
    !allowedTypes.includes(type) || !allowedScopes.includes(scope) || !Number.isFinite(amount) || amount <= 0 || type === "PERCENTAGE" && amount > 100 ||
    !Number.isFinite(minimum) || minimum < 0 || maximum !== null && (!Number.isFinite(maximum) || maximum < 0) ||
    limit !== null && (!Number.isSafeInteger(limit) || limit < 0) || customerLimit !== null && (!Number.isSafeInteger(customerLimit) || customerLimit < 1) ||
    !startsAt || !endsAt || endsAt <= startsAt || !categoryIds || !productIds ||
    scope === "ALL" && (categoryIds.length > 0 || productIds.length > 0) ||
    scope === "CATEGORIES" && (!categoryIds.length || productIds.length > 0) ||
    scope === "PRODUCTS" && (!productIds.length || categoryIds.length > 0)) {
    return { kind: "error", message: "Thông tin chương trình hoặc phạm vi áp dụng không hợp lệ." };
  }
  try {
    const { error } = await createAdminClient().rpc("admin_save_coupon", {
      p_coupon_id: id || null, p_actor_id: user.id, p_code: code, p_name: name, p_description: description || null,
      p_discount_type: type as Database["public"]["Enums"]["discount_type"], p_discount_value: amount,
      p_minimum_order_amount: minimum, p_maximum_discount_amount: maximum, p_usage_limit: limit,
      p_per_customer_limit: customerLimit, p_application_scope: scope, p_starts_at: startsAt.toISOString(),
      p_ends_at: endsAt.toISOString(), p_is_active: text(form, "active") === "true",
      p_category_ids: categoryIds, p_product_ids: productIds,
    });
    if (error) return { kind: "error", message: resultMessage(error.message) };
    refresh();
    return { kind: "success", message: id ? "Đã cập nhật chương trình khuyến mãi." : "Đã tạo chương trình khuyến mãi." };
  } catch (error) {
    console.error("Admin coupon save failed:", error);
    return { kind: "error", message: "Không thể lưu chương trình khuyến mãi." };
  }
}

export async function setCouponActiveAction(_state: AccountActionState, form: FormData): Promise<AccountActionState> {
  await requireAdmin();
  const id = text(form, "id"), activeText = text(form, "active");
  if (!uuid(id) || !["true", "false"].includes(activeText)) return { kind: "error", message: "Yêu cầu cập nhật trạng thái không hợp lệ." };
  try {
    const { data, error } = await createAdminClient().from("promotions").update({ is_active: activeText === "true" }).eq("id", id).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return { kind: "error", message: "Không tìm thấy chương trình khuyến mãi." };
    refresh();
    return { kind: "success", message: activeText === "true" ? "Đã kích hoạt mã giảm giá." : "Đã vô hiệu hóa mã; lịch sử đơn hàng được giữ nguyên." };
  } catch (error) {
    console.error("Admin coupon status update failed:", error);
    return { kind: "error", message: "Không thể cập nhật trạng thái mã giảm giá." };
  }
}
