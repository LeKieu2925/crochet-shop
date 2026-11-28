import Form from "next/form";
import Link from "next/link";
import { AdminCouponManager } from "@/components/admin/admin-coupon-manager";
import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminPromotionOptions, getAdminPromotions } from "@/services/admin.service";
import type { AdminPromotionStatus } from "@/services/admin.service";
import styles from "./admin-promotions.module.css";

export const dynamic = "force-dynamic";
type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const statuses: AdminPromotionStatus[] = ["SCHEDULED", "ACTIVE", "EXPIRED", "DISABLED"];
const types = ["PERCENTAGE", "FIXED_AMOUNT"];
const scopes = ["ALL", "CATEGORIES", "PRODUCTS"];
const sorts = ["newest", "name", "usage"];
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";

export default async function AdminPromotionsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const filters = { query: first(params.q).slice(0, 80), status: first(params.status), type: first(params.type), scope: first(params.scope), sort: first(params.sort) };
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);
  let loaded: { result: Awaited<ReturnType<typeof getAdminPromotions>>; options: Awaited<ReturnType<typeof getAdminPromotionOptions>> } | null = null;
  try {
    const [result, options] = await Promise.all([
      getAdminPromotions({ page, query: filters.query, status: statuses.includes(filters.status as AdminPromotionStatus) ? filters.status as AdminPromotionStatus : undefined, type: types.includes(filters.type) ? filters.type as "PERCENTAGE" | "FIXED_AMOUNT" : undefined, scope: scopes.includes(filters.scope) ? filters.scope as "ALL" | "CATEGORIES" | "PRODUCTS" : undefined, sort: sorts.includes(filters.sort) ? filters.sort as "newest" | "name" | "usage" : "newest" }),
      getAdminPromotionOptions(),
    ]);
    loaded = { result, options };
  } catch (error) { console.error("Admin promotion page query failed:", error); }
  return <main className="admin-page"><header className={styles.header}><h1>Quản lý chương trình khuyến mãi</h1></header>
    <Form key={JSON.stringify(filters)} className={styles.filters} action="/admin/promotions"><input className={styles.search} name="q" type="search" maxLength={80} defaultValue={filters.query} placeholder="Tìm tên chương trình hoặc mã…" aria-label="Tìm khuyến mãi"/>
      <select name="status" defaultValue={filters.status}><option value="">Tất cả trạng thái</option><option value="SCHEDULED">Sắp diễn ra</option><option value="ACTIVE">Đang diễn ra</option><option value="EXPIRED">Đã hết hạn</option><option value="DISABLED">Đã vô hiệu hóa</option></select>
      <select name="type" defaultValue={filters.type}><option value="">Tất cả loại giảm</option><option value="PERCENTAGE">Phần trăm</option><option value="FIXED_AMOUNT">Số tiền cố định</option></select>
      <select name="scope" defaultValue={filters.scope}><option value="">Mọi phạm vi</option><option value="ALL">Toàn bộ sản phẩm</option><option value="CATEGORIES">Danh mục</option><option value="PRODUCTS">Sản phẩm cụ thể</option></select>
      <select name="sort" defaultValue={filters.sort || "newest"} aria-label="Sắp xếp"><option value="newest">Mới tạo</option><option value="name">Tên A–Z</option><option value="usage">Lượt dùng cao</option></select>
      <button type="submit">Lọc</button><Link href="/admin/promotions">Xóa lọc</Link>
    </Form>
    <section className="admin-panel">{loaded ? <AdminCouponManager result={loaded.result} options={loaded.options} filters={filters}/> : "Không tải được dữ liệu mã giảm giá. Hãy áp dụng migration 202611250007_coupon_management.sql và kiểm tra cấu hình Supabase."}</section>
  </main>;
}
