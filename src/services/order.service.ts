import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CustomerOrderStatus } from "@/lib/order-status";
import type { Database } from "@/types/database.types";

export const customerOrderPageSize = 20;

export function isOrderId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export async function getCustomerOrders(db: SupabaseClient<Database>, userId: string, page: number) {
  const query = db.from("orders").select("id, order_code, status, payment_status, total_amount, created_at", { count: "exact" })
    .eq("user_id", userId).order("created_at", { ascending: false }).order("id", { ascending: false });
  const from = (page - 1) * customerOrderPageSize;
  return query.range(from, from + customerOrderPageSize - 1);
}

export async function getCustomerOrder(db: SupabaseClient<Database>, userId: string, id: string) {
  const { data: order, error } = await db.from("orders")
    .select("id, order_code, status, payment_status, total_amount, created_at, recipient_name, shipping_address, recipient_phone")
    .eq("id", id).eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Không thể tải thông tin đơn hàng.");
  if (!order) return null;

  const [items, history] = await Promise.all([
    db.from("order_items").select("id, product_name_snapshot, color, quantity, subtotal").eq("order_id", id).order("id"),
    db.from("order_status_history").select("id, new_status, note, created_at")
      .eq("order_id", id).eq("event_type", "ORDER").order("created_at").order("id"),
  ]);
  if (items.error) throw new Error("Không thể tải sản phẩm trong đơn hàng.");
  return { ...order, items: items.data, history: history.data ?? [], historyUnavailable: Boolean(history.error) };
}

export async function changeCustomerOrderStatus(id: string, status: CustomerOrderStatus, actorId: string, reason: string | null) {
  const { error } = await createAdminClient().rpc("customer_transition_order_status", {
    p_order_id: id, p_next_status: status, p_actor_id: actorId, p_reason: reason,
  });
  return error ? mapOrderMutationError(error.message) : null;
}

export function mapOrderMutationError(message: string) {
  if (message.includes("ADMIN_ACTOR_REQUIRED") || message.includes("ORDER_ACTOR_REQUIRED")) return "Phiên đăng nhập không còn hợp lệ. Hãy đăng nhập lại.";
  if (message.includes("PAYMENT_REFUND_REQUIRED")) return "Đơn đã thanh toán. Hãy ghi nhận hoàn tiền trước khi hủy hoặc hoàn tất trả hàng.";
  if (message.includes("CANCELLED_ORDER_CANNOT_BE_PAID") || message.includes("CLOSED_ORDER_CANNOT_BE_PAID")) return "Không thể ghi nhận thanh toán cho đơn đã hủy hoặc đã trả hàng.";
  if (message.includes("ORDER_NOT_FOUND")) return "Không tìm thấy đơn hàng.";
  if (message.includes("INVALID_ORDER_STATUS_TRANSITION")) return "Thao tác không còn hợp lệ. Hãy tải lại để xem trạng thái hiện tại.";
  if (message.includes("INVALID_PAYMENT_STATUS_TRANSITION")) return "Chuyển trạng thái thanh toán không hợp lệ.";
  if (message.includes("RETURN_REASON_REQUIRED")) return "Hãy nhập lý do trả hàng, tối đa 500 ký tự.";
  if (message.includes("ORDER_PRODUCT_MISSING_CANNOT_RESTOCK")) return "Không thể hủy đơn vì có sản phẩm không còn trong danh mục.";
  if (message.includes("RESTOCK_FAILED_OR_OVERFLOW")) return "Không thể hoàn tồn kho do dữ liệu vừa thay đổi hoặc vượt giới hạn.";
  return "Không thể cập nhật đơn hàng. Hãy tải lại trang và thử lại.";
}
