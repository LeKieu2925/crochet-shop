import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database.types";

export async function getAdminDashboard() {
  const db = createAdminClient();
  const [products, categories, profiles, lessons, charts, orderCount, orders, pendingOrders] = await Promise.all([
    db.from("products").select("id", { count: "exact", head: true }),
    db.from("categories").select("id", { count: "exact", head: true }),
    db.from("user_profiles").select("id", { count: "exact", head: true }),
    db.from("lessons").select("id", { count: "exact", head: true }),
    db.from("charts").select("id", { count: "exact", head: true }),
    db.from("orders").select("id", { count: "exact", head: true }),
    db.from("orders").select("id, order_code, status, total_amount, created_at").order("created_at", { ascending: false }).order("id", { ascending: false }).limit(8),
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "PENDING"),
  ]);
  const failure = products.error ?? categories.error ?? profiles.error ?? lessons.error ?? charts.error ?? orderCount.error ?? orders.error ?? pendingOrders.error;
  if (failure) throw new Error("Không thể tải số liệu quản trị từ CSDL.");
  const completedOrders = await fetchAllRows((from, to) => db.from("orders").select("total_amount").eq("status", "COMPLETED").order("id", { ascending: true }).range(from, to));
  const recentOrders = orders.data ?? [];
  return {
    productCount: products.count ?? 0,
    categoryCount: categories.count ?? 0,
    userCount: profiles.count ?? 0,
    lessonCount: lessons.count ?? 0,
    chartCount: charts.count ?? 0,
    orderCount: orderCount.count ?? 0,
    pendingCount: pendingOrders.count ?? 0,
    completedRevenue: completedOrders.reduce((sum, order) => sum + Number(order.total_amount), 0),
    recentOrders,
  };
}

async function fetchAllRows<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const pageSize = 500;
  const rows: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await fetchPage(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) return rows;
  }
}

export async function getAdminCategories() { const db = createAdminClient(); return fetchAllRows((from, to) => db.from("categories").select("*").order("name").order("id").range(from, to)); }
export async function getAdminOrders(page = 1, pageSize = 50) {
  const db = createAdminClient();
  const { count, error: countError } = await db.from("orders").select("id", { count: "exact", head: true });
  if (countError) throw new Error("Không thể đếm đơn hàng.");
  const total = count ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, Math.trunc(page) || 1), pageCount);
  const from = (currentPage - 1) * pageSize;
  const { data: orders, error } = await db.from("orders").select("*").order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, from + pageSize - 1);
  if (error) throw new Error("Không thể tải đơn hàng.");
  const currentOrders = orders ?? [];
  const items: Database["public"]["Tables"]["order_items"]["Row"][] = [];
  const orderIds = currentOrders.map((order) => order.id);
  if (orderIds.length) items.push(...await fetchAllRows((start, end) => db.from("order_items").select("*").in("order_id", orderIds).order("id").range(start, end)));
  const itemsByOrder = new Map<string, typeof items>();
  for (const item of items) itemsByOrder.set(item.order_id, [...(itemsByOrder.get(item.order_id) ?? []), item]);
  return { data: currentOrders.map((order) => ({ ...order, items: itemsByOrder.get(order.id) ?? [] })), total, page: currentPage, pageSize };
}

export async function getAdminUsers() { const db = createAdminClient(); return fetchAllRows((from, to) => db.from("user_profiles").select("id, full_name, phone, role, is_active, created_at").order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, to)); }
export async function getAdminLessons() { const db = createAdminClient(); return fetchAllRows((from, to) => db.from("lessons").select("*").order("updated_at", { ascending: false }).order("id", { ascending: false }).range(from, to)); }
export async function getAdminCharts() { const db = createAdminClient(); return fetchAllRows((from, to) => db.from("charts").select("*").order("updated_at", { ascending: false }).order("id", { ascending: false }).range(from, to)); }
export async function getAdminPromotions() { const db = createAdminClient(); return fetchAllRows((from, to) => db.from("promotions").select("*").order("updated_at", { ascending: false }).order("id", { ascending: false }).range(from, to)); }

export type OrderStatus = Database["public"]["Enums"]["order_status"];
export const orderStatuses: OrderStatus[] = ["PENDING", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"];

export async function changeAdminOrderStatus(orderId: string, nextStatus: OrderStatus) {
  const db = createAdminClient();
  const { data: order, error: orderError } = await db.from("orders").select("status").eq("id", orderId).maybeSingle();
  if (orderError) throw new Error("Không thể đọc trạng thái đơn hàng.");
  if (!order) return { error: "Không tìm thấy đơn hàng." };
  const transitions: Record<OrderStatus, OrderStatus[]> = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["SHIPPING", "CANCELLED"],
    SHIPPING: ["COMPLETED"],
    COMPLETED: [],
    CANCELLED: [],
  };
  if (order.status === nextStatus) return { error: null };
  if (!transitions[order.status].includes(nextStatus)) return { error: "Không thể chuyển đơn hàng sang trạng thái này." };

  const restocks: Array<{ id: string; oldStock: number; quantity: number }> = [];
  const rollbackRestocks = async () => {
    let rollbackFailed = false;
    for (const item of [...restocks].reverse()) {
      const { data, error } = await db.from("products").update({ stock: item.oldStock }).eq("id", item.id).eq("stock", item.oldStock + item.quantity).select("id").maybeSingle();
      if (error || !data) { rollbackFailed = true; console.error("Could not reverse inventory restoration after order cancellation failure:", orderId, item.id); }
    }
    return rollbackFailed;
  };

  if (nextStatus === "CANCELLED") {
    const { data: items, error: itemsError } = await db.from("order_items").select("product_id, quantity").eq("order_id", orderId);
    if (itemsError) throw new Error("Không thể đọc chi tiết đơn để hoàn tồn kho.");
    const quantities = new Map<string, number>();
    for (const item of items ?? []) if (item.product_id) quantities.set(item.product_id, (quantities.get(item.product_id) ?? 0) + item.quantity);
    const productIds = [...quantities.keys()];
    const { data: products, error: productsError } = productIds.length
      ? await db.from("products").select("id, stock").in("id", productIds)
      : { data: [], error: null };
    if (productsError || !products) throw new Error("Không thể kiểm tra tồn kho khi hủy đơn.");
    if (products.length !== productIds.length) throw new Error("Một số sản phẩm không còn trong CSDL; chưa thể hoàn tồn kho.");
    for (const product of products) {
      const quantity = quantities.get(product.id) ?? 0;
      if (product.stock + quantity > 2_147_483_647) throw new Error("Số lượng hoàn kho vượt giới hạn CSDL.");
      const { data, error } = await db.from("products").update({ stock: product.stock + quantity }).eq("id", product.id).eq("stock", product.stock).select("id").maybeSingle();
      if (error || !data) {
        const rollbackFailed = await rollbackRestocks();
        throw new Error(rollbackFailed ? "Không hoàn tất hủy đơn và cần kiểm tra tồn kho thủ công." : "Tồn kho vừa thay đổi; chưa hủy được đơn. Hãy thử lại.");
      }
      restocks.push({ id: product.id, oldStock: product.stock, quantity });
    }
  }

  const { data: updated, error: updateError } = await db.from("orders").update({ status: nextStatus }).eq("id", orderId).eq("status", order.status).select("id").maybeSingle();
  if (updateError || !updated) {
    const rollbackFailed = await rollbackRestocks();
    if (rollbackFailed) throw new Error("Trạng thái đơn đã thay đổi đồng thời; cần kiểm tra tồn kho thủ công.");
    if (updateError) throw new Error("Không thể cập nhật trạng thái đơn hàng.");
    return { error: "Đơn hàng đã được cập nhật ở nơi khác. Tải lại trang để xem trạng thái mới." };
  }
  return { error: null };
}
