import "server-only";

import type { User as AuthUser } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database.types";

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
export async function getAdminCategoriesWithProductCounts() {
  const db = createAdminClient();
  const categories = await getAdminCategories();
  const counted = await Promise.all(categories.map(async (category) => {
    const { count, error } = await db.from("products").select("id", { count: "exact", head: true }).eq("category_id", category.id);
    if (error) throw new Error("Không thể đếm sản phẩm trong danh mục.");
    return { ...category, productCount: count ?? 0 };
  }));
  return counted;
}
export type OrderStatus = Database["public"]["Enums"]["order_status"];
export type PaymentStatus = Database["public"]["Enums"]["payment_status"];
export const orderStatuses: OrderStatus[] = ["PENDING", "CONFIRMED", "PREPARING", "SHIPPING", "COMPLETED", "CANCELLED"];
export const paymentStatuses: PaymentStatus[] = ["UNPAID", "PAID", "REFUNDED"];

export type AdminOrderFilters = {
  page?: number;
  query?: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  fromDate?: string;
  toDate?: string;
};

export async function getAdminOrders(filters: AdminOrderFilters = {}) {
  const db = createAdminClient();
  const pageSize = 25;
  const buildFilteredQuery = (head = false) => {
    let query = db.from("orders").select("*", { count: "exact", head });
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.paymentStatus) query = query.eq("payment_status", filters.paymentStatus);
    if (filters.fromDate) query = query.gte("created_at", `${filters.fromDate}T00:00:00+07:00`);
    if (filters.toDate) {
      const exclusiveEnd = new Date(`${filters.toDate}T00:00:00+07:00`);
      exclusiveEnd.setUTCDate(exclusiveEnd.getUTCDate() + 1);
      query = query.lt("created_at", exclusiveEnd.toISOString());
    }
    const term = filters.query?.trim().replace(/[^\p{L}\p{N} +_-]/gu, " ").replace(/\s+/g, " ").slice(0, 100);
    if (term) query = query.or(`order_code.ilike.%${term}%,recipient_name.ilike.%${term}%,recipient_phone.ilike.%${term}%`);
    return query;
  };

  const { count, error: countError } = await buildFilteredQuery(true);
  if (countError) throw new Error("Không thể đếm đơn hàng.");
  const total = count ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, Math.trunc(filters.page ?? 1) || 1), pageCount);
  const from = (currentPage - 1) * pageSize;
  const { data: orders, error } = await buildFilteredQuery().order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, from + pageSize - 1);
  if (error) throw new Error("Không thể tải đơn hàng.");
  const currentOrders = orders ?? [];
  const items: Database["public"]["Tables"]["order_items"]["Row"][] = [];
  const orderIds = currentOrders.map((order) => order.id);
  const userIds = [...new Set(currentOrders.flatMap((order) => order.user_id ? [order.user_id] : []))];
  const [itemRows, profileRows] = orderIds.length ? await Promise.all([
    fetchAllRows((start, end) => db.from("order_items").select("*").in("order_id", orderIds).order("id").range(start, end)),
    userIds.length ? fetchAllRows((start, end) => db.from("user_profiles").select("id, full_name, phone").in("id", userIds).order("id").range(start, end)) : Promise.resolve([]),
  ]) : [[], []];
  let historyRows: Database["public"]["Tables"]["order_status_history"]["Row"][] = [];
  let historyAvailable = true;
  if (orderIds.length) {
    const { data, error } = await db.from("order_status_history").select("id, order_id, event_type, previous_status, new_status, changed_by, note, created_at").in("order_id", orderIds).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(5000);
    if (error) {
      if (error.code === "42P01" || error.code === "PGRST205") historyAvailable = false;
      else throw new Error("Không thể tải lịch sử đơn hàng.");
    } else historyRows = data ?? [];
  }
  items.push(...itemRows);
  const itemsByOrder = new Map<string, typeof items>();
  for (const item of items) itemsByOrder.set(item.order_id, [...(itemsByOrder.get(item.order_id) ?? []), item]);
  const historyByOrder = new Map<string, typeof historyRows>();
  for (const entry of historyRows) historyByOrder.set(entry.order_id, [...(historyByOrder.get(entry.order_id) ?? []), entry]);
  const profilesById = new Map(profileRows.map((profile) => [profile.id, profile]));
  return {
    data: currentOrders.map((order) => ({ ...order, items: itemsByOrder.get(order.id) ?? [], history: historyByOrder.get(order.id) ?? [], customer: order.user_id ? profilesById.get(order.user_id) ?? null : null })),
    total, page: currentPage, pageSize, historyAvailable,
  };
}

export type AdminUserFilters = { page?: number; query?: string; role?: Database["public"]["Enums"]["user_role"]; active?: boolean };
export type AdminUserUpdate = {
  userId: string; actorId: string; fullName: string; phone: string | null; avatarUrl: string | null;
  defaultAddress: string | null; role: Database["public"]["Enums"]["user_role"]; active: boolean;
};
export async function getAdminUsers(filters: AdminUserFilters = {}) {
  const db = createAdminClient();
  const [profiles, orderRows] = await Promise.all([
    fetchAllRows((from, to) => db.from("user_profiles").select("id, full_name, phone, avatar_url, role, default_address, is_active, created_at, updated_at").order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, to)),
    fetchAllRows((from, to) => db.from("orders").select("id, user_id, order_code, status, payment_status, total_amount, created_at").order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, to)),
  ]);

  const authUsers: AuthUser[] = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error("Không thể tải email từ Supabase Auth.");
    authUsers.push(...data.users);
    if (data.users.length < 1000) break;
  }
  const authById = new Map(authUsers.map((user) => [user.id, user]));
  const ordersByUser = new Map<string, typeof orderRows>();
  for (const order of orderRows) {
    if (order.user_id) ordersByUser.set(order.user_id, [...(ordersByUser.get(order.user_id) ?? []), order]);
  }

  const term = filters.query?.trim().toLocaleLowerCase();
  const filtered = profiles.filter((profile) => {
    const authUser = authById.get(profile.id);
    const matchesQuery = !term || [profile.full_name, profile.phone ?? "", authUser?.email ?? ""].some((field) => field.toLocaleLowerCase().includes(term));
    return matchesQuery && (!filters.role || profile.role === filters.role) && (filters.active === undefined || profile.is_active === filters.active);
  });
  const pageSize = 20;
  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, Math.trunc(filters.page ?? 1) || 1), pageCount);
  const start = (currentPage - 1) * pageSize;
  const data = filtered.slice(start, start + pageSize).map((profile) => {
    const userOrders = ordersByUser.get(profile.id) ?? [];
    const paidCompletedOrders = userOrders.filter((order) => order.status === "COMPLETED" && order.payment_status === "PAID");
    const authUser = authById.get(profile.id);
    return {
      ...profile,
      email: authUser?.email ?? null,
      registeredAt: authUser?.created_at ?? profile.created_at,
      orderCount: userOrders.length,
      totalSpent: paidCompletedOrders.reduce((sum, order) => sum + Number(order.total_amount), 0),
      orders: userOrders,
    };
  });
  return { data, total, page: currentPage, pageSize, pageCount };
}
export async function updateAdminUserProfile(input: AdminUserUpdate) {
  const { data, error } = await createAdminClient().rpc("admin_manage_user_profile", {
    p_user_id: input.userId, p_actor_id: input.actorId, p_full_name: input.fullName, p_phone: input.phone,
    p_avatar_url: input.avatarUrl, p_default_address: input.defaultAddress, p_role: input.role, p_is_active: input.active,
  });
  if (error) {
    const message = error.message;
    if (message.includes("USER_NOT_FOUND")) return { error: "Không tìm thấy tài khoản." };
    if (message.includes("LAST_ACTIVE_ADMIN")) return { error: "Không thể hạ quyền hoặc khóa Admin cuối cùng đang hoạt động." };
    if (message.includes("SELF_ADMIN_CHANGE_FORBIDDEN")) return { error: "Không thể tự khóa hoặc tự thay đổi quyền của tài khoản đang đăng nhập." };
    if (message.includes("ADMIN_ACTOR_REQUIRED")) return { error: "Phiên Admin không còn hợp lệ. Hãy đăng nhập lại." };
    return { error: "Không thể cập nhật tài khoản. Hãy tải lại và thử lại." };
  }
  return { error: null, changed: data === true };
}
export type AdminLessonFilters = { page?: number; query?: string; topic?: string; level?: Database["public"]["Enums"]["skill_level"]; status?: "DRAFT" | "PUBLISHED" | "HIDDEN" };
export async function getAdminLessons(filters: AdminLessonFilters = {}) {
  const db = createAdminClient();
  const pageSize = 15;
  const buildQuery = (head = false) => {
    let query = db.from("lessons").select("*", { count: "exact", head });
    const search = filters.query?.trim().replace(/[^\p{L}\p{N} +_-]/gu, " ").replace(/\s+/g, " ").slice(0, 100);
    if (search) query = query.ilike("title", `%${search}%`);
    if (filters.topic) query = query.eq("topic", filters.topic);
    if (filters.level) query = query.eq("level", filters.level);
    if (filters.status) query = query.eq("publication_status", filters.status);
    return query;
  };
  const { count, error: countError } = await buildQuery(true);
  if (countError) throw new Error("Không thể đếm bài hướng dẫn.");
  const total = count ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, Math.trunc(filters.page ?? 1) || 1), pageCount);
  const from = (page - 1) * pageSize;
  const { data: lessons, error } = await buildQuery().order("updated_at", { ascending: false }).order("id", { ascending: false }).range(from, from + pageSize - 1);
  if (error) throw new Error("Không thể tải bài hướng dẫn.");
  return { data: lessons ?? [], total, page, pageSize, pageCount };
}
export async function getAdminLessonsWithVideos() {
  const db = createAdminClient();
  return fetchAllRows((from, to) => db.from("lessons").select("*").not("video_url", "is", null).order("title").order("id").range(from, to));
}
export type AdminTutorialVideoFilters = { page?: number; query?: string; topic?: string; level?: Database["public"]["Enums"]["skill_level"]; status?: "DRAFT" | "PUBLISHED" | "HIDDEN" };
export async function getAdminTutorialVideos(filters: AdminTutorialVideoFilters = {}) {
  const db = createAdminClient();
  const pageSize = 12;
  const buildQuery = (head = false) => {
    let query = db.from("tutorial_media").select("*", { count: "exact", head });
    const term = filters.query?.trim().slice(0, 100).replace(/[\\%_]/g, "\\$&");
    if (term) query = query.ilike("title", `%${term}%`);
    if (filters.topic) query = query.eq("topic", filters.topic);
    if (filters.level) query = query.eq("level", filters.level);
    if (filters.status) query = query.eq("publication_status", filters.status);
    return query;
  };
  const { count, error: countError } = await buildQuery(true);
  if (countError) throw new Error("Không thể đếm video hướng dẫn.");
  const total = count ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, Math.trunc(filters.page ?? 1) || 1), pageCount);
  const { data, error } = await buildQuery().order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1);
  if (error) {
    console.error("Admin tutorial video list query failed:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
    throw new Error("Không thể tải video hướng dẫn.");
  }
  const lessonIds = [...new Set((data ?? []).flatMap((video) => video.lesson_id ? [video.lesson_id] : []))];
  const lessons = lessonIds.length ? await fetchAllRows((from, to) => db.from("lessons").select("id, title, slug").in("id", lessonIds).order("title").range(from, to)) : [];
  const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  return { data: (data ?? []).map((video) => ({ ...video, lesson: video.lesson_id ? lessonById.get(video.lesson_id) ?? null : null })), total, page, pageSize, pageCount };
}
export type AdminChartFilters = { page?: number; query?: string; theme?: string; level?: Database["public"]["Enums"]["skill_level"]; status?: "DRAFT" | "PUBLISHED"; sort?: "newest" | "oldest" | "views" | "title" };
export async function getAdminCharts(filters: AdminChartFilters = {}) {
  const db = createAdminClient();
  const pageSize = 15;
  const buildQuery = (head = false) => {
    let query = db.from("charts").select("*", { count: "exact", head });
    const term = filters.query?.trim().replace(/[\\%_]/g, "\\$&").slice(0, 100);
    if (term) query = query.or(`title.ilike.%${term}%,slug.ilike.%${term}%`);
    if (filters.theme) query = query.eq("theme", filters.theme);
    if (filters.level) query = query.eq("level", filters.level);
    if (filters.status) query = query.eq("is_published", filters.status === "PUBLISHED");
    return query;
  };
  const { count, error: countError } = await buildQuery(true);
  if (countError) throw new Error("Không thể đếm chart trong CSDL.");
  const total = count ?? 0, pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, Math.trunc(filters.page ?? 1) || 1), pageCount);
  let query = buildQuery().range((page - 1) * pageSize, page * pageSize - 1);
  if (filters.sort === "oldest") query = query.order("created_at", { ascending: true }).order("id", { ascending: true });
  else if (filters.sort === "views") query = query.order("view_count", { ascending: false }).order("created_at", { ascending: false });
  else if (filters.sort === "title") query = query.order("title", { ascending: true }).order("id", { ascending: true });
  else query = query.order("created_at", { ascending: false }).order("id", { ascending: false });
  const { data, error } = await query;
  if (error) throw new Error("Không thể tải danh sách chart.");
  const rows = data ?? [], ids = rows.map((row) => row.id);
  const [images, favoriteCounts] = ids.length ? await Promise.all([
    fetchAllRows((from, to) => db.from("chart_images").select("id, chart_id, image_url, storage_path, alt_text, sort_order, created_at").in("chart_id", ids).order("sort_order").range(from, to)),
    Promise.all(ids.map(async (chartId) => {
      const { count, error } = await db.from("chart_favorites").select("id", { count: "exact", head: true }).eq("chart_id", chartId);
      if (error) throw new Error("Không thể đếm lượt yêu thích chart.");
      return [chartId, count ?? 0] as const;
    })),
  ]) : [[], []];
  const imagesByChart = new Map<string, typeof images>();
  for (const image of images) imagesByChart.set(image.chart_id, [...(imagesByChart.get(image.chart_id) ?? []), image]);
  const favoriteCountByChart = new Map(favoriteCounts);
  return { data: rows.map((chart) => ({ ...chart, gallery: imagesByChart.get(chart.id) ?? [], favoriteCount: favoriteCountByChart.get(chart.id) ?? 0 })), total, page, pageSize, pageCount };
}
export type AdminPromotionStatus = "SCHEDULED" | "ACTIVE" | "EXPIRED" | "DISABLED";
export type AdminPromotionFilters = { page?: number; query?: string; status?: AdminPromotionStatus; type?: Database["public"]["Enums"]["discount_type"]; scope?: "ALL" | "CATEGORIES" | "PRODUCTS"; sort?: "newest" | "name" | "usage" };
export async function getAdminPromotions(filters: AdminPromotionFilters = {}) {
  const db = createAdminClient(), now = new Date().toISOString(), pageSize = 15;
  const buildQuery = (head = false) => {
    let query = db.from("promotions").select("*", { count: "exact", head });
    const term = filters.query?.trim().replace(/[^\p{L}\p{N} _-]/gu, " ").replace(/\s+/g, " ").slice(0, 80);
    if (term) query = query.or(`code.ilike.%${term}%,name.ilike.%${term}%`);
    if (filters.type) query = query.eq("discount_type", filters.type);
    if (filters.scope) query = query.eq("application_scope", filters.scope);
    if (filters.status === "DISABLED") query = query.eq("is_active", false);
    if (filters.status === "SCHEDULED") query = query.eq("is_active", true).gt("starts_at", now);
    if (filters.status === "ACTIVE") query = query.eq("is_active", true).lte("starts_at", now).gt("ends_at", now);
    if (filters.status === "EXPIRED") query = query.eq("is_active", true).lte("ends_at", now);
    return query;
  };
  const { count, error: countError } = await buildQuery(true);
  if (countError) throw new Error("Không thể đếm chương trình khuyến mãi.");
  const total = count ?? 0, pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, Math.trunc(filters.page ?? 1) || 1), pageCount);
  let query = buildQuery().range((page - 1) * pageSize, page * pageSize - 1);
  if (filters.sort === "name") query = query.order("name").order("id");
  else if (filters.sort === "usage") query = query.order("usage_count", { ascending: false }).order("updated_at", { ascending: false });
  else query = query.order("created_at", { ascending: false }).order("id", { ascending: false });
  const { data, error } = await query;
  if (error) throw new Error("Không thể tải danh sách khuyến mãi.");
  const rows = data ?? [], ids = rows.map((item) => item.id);
  const [categoryRows, productRows] = ids.length ? await Promise.all([
    fetchAllRows((from, to) => db.from("promotion_categories").select("promotion_id, category_id").in("promotion_id", ids).order("category_id").range(from, to)),
    fetchAllRows((from, to) => db.from("promotion_products").select("promotion_id, product_id").in("promotion_id", ids).order("product_id").range(from, to)),
  ]) : [[], []];
  const categoriesByCoupon = new Map<string, string[]>(), productsByCoupon = new Map<string, string[]>();
  for (const row of categoryRows) categoriesByCoupon.set(row.promotion_id, [...(categoriesByCoupon.get(row.promotion_id) ?? []), row.category_id]);
  for (const row of productRows) productsByCoupon.set(row.promotion_id, [...(productsByCoupon.get(row.promotion_id) ?? []), row.product_id]);
  return { data: rows.map((item) => ({ ...item, status: promotionStatus(item.is_active, item.starts_at, item.ends_at, now), categoryIds: categoriesByCoupon.get(item.id) ?? [], productIds: productsByCoupon.get(item.id) ?? [] })), total, page, pageSize, pageCount };
}
export async function getAdminPromotionOptions() {
  const db = createAdminClient();
  const [categories, products] = await Promise.all([
    fetchAllRows((from, to) => db.from("categories").select("id, name, is_active").order("name").order("id").range(from, to)),
    fetchAllRows((from, to) => db.from("products").select("id, name, category_id, is_active").order("name").order("id").range(from, to)),
  ]);
  return { categories, products };
}
function promotionStatus(active: boolean, startsAt: string, endsAt: string, now: string): AdminPromotionStatus {
  if (!active) return "DISABLED";
  if (startsAt > now) return "SCHEDULED";
  if (endsAt <= now) return "EXPIRED";
  return "ACTIVE";
}

export async function changeAdminOrderStatus(orderId: string, nextStatus: OrderStatus, actorId: string) {
  const db = createAdminClient();
  const { data, error } = await db.rpc("admin_transition_order_status", { p_order_id: orderId, p_next_status: nextStatus, p_actor_id: actorId });
  if (error) return { error: mapOrderMutationError(error.message) };
  return { error: null, changed: data?.[0]?.changed ?? false };
}

export async function changeAdminPaymentStatus(orderId: string, nextStatus: PaymentStatus, actorId: string) {
  const db = createAdminClient();
  const { data, error } = await db.rpc("admin_transition_payment_status", { p_order_id: orderId, p_next_status: nextStatus, p_actor_id: actorId });
  if (error) return { error: mapOrderMutationError(error.message) };
  return { error: null, changed: data?.[0]?.changed ?? false };
}

function mapOrderMutationError(message: string) {
  if (message.includes("ADMIN_ACTOR_REQUIRED")) return "Phiên Admin không còn hợp lệ. Hãy đăng nhập lại bằng tài khoản Admin đang hoạt động.";
  if (message.includes("PAYMENT_REFUND_REQUIRED")) return "Đơn đã thanh toán. Hãy ghi nhận hoàn tiền trước khi hủy đơn.";
  if (message.includes("CANCELLED_ORDER_CANNOT_BE_PAID")) return "Không thể ghi nhận thanh toán cho đơn đã hủy.";
  if (message.includes("ORDER_NOT_FOUND")) return "Không tìm thấy đơn hàng.";
  if (message.includes("INVALID_ORDER_STATUS_TRANSITION")) return "Trạng thái đơn hàng không hợp lệ hoặc đã được cập nhật ở nơi khác.";
  if (message.includes("INVALID_PAYMENT_STATUS_TRANSITION")) return "Chuyển trạng thái thanh toán không hợp lệ.";
  if (message.includes("ORDER_PRODUCT_MISSING_CANNOT_RESTOCK")) return "Không thể hủy: có sản phẩm trong đơn không còn trong danh mục sản phẩm.";
  if (message.includes("RESTOCK_FAILED_OR_OVERFLOW")) return "Không thể hoàn tồn kho do dữ liệu vừa thay đổi hoặc vượt giới hạn.";
  return "Không thể cập nhật đơn hàng. Hãy tải lại trang và thử lại.";
}
