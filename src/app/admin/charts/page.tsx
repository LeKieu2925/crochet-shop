import Form from "next/form";
import Link from "next/link";
import { AdminChartManager } from "@/components/admin/admin-chart-manager";
import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminCharts } from "@/services/admin.service";
import styles from "./admin-charts.module.css";

export const dynamic = "force-dynamic";
type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const themes = ["Thú bông", "Túi xách", "Hoa len", "Quần áo", "Phụ kiện"];
const levels = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
const statuses = ["DRAFT", "PUBLISHED"];
const sorts = ["newest", "oldest", "views", "title"];
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";

export default async function AdminChartsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const filters = { query: first(params.q).slice(0, 100), theme: first(params.theme), level: first(params.level), status: first(params.status), sort: first(params.sort) };
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);
  let result: Awaited<ReturnType<typeof getAdminCharts>> | null = null;
  try {
    result = await getAdminCharts({ page, query: filters.query, theme: themes.includes(filters.theme) ? filters.theme : undefined, level: levels.includes(filters.level) ? filters.level as "BEGINNER" | "INTERMEDIATE" | "ADVANCED" : undefined, status: statuses.includes(filters.status) ? filters.status as "DRAFT" | "PUBLISHED" : undefined, sort: sorts.includes(filters.sort) ? filters.sort as "newest" | "oldest" | "views" | "title" : "newest" });
  } catch (error) { console.error("Admin chart library load failed:", error); }
  return <main className="admin-page"><header className={styles.header}><h1>Quản lý thư viện Chart</h1></header>
    <Form key={JSON.stringify(filters)} className={styles.filters} action="/admin/charts"><input className={styles.search} name="q" type="search" maxLength={100} defaultValue={filters.query} placeholder="Tìm tên hoặc slug chart…" aria-label="Tìm chart"/>
        <select name="theme" defaultValue={filters.theme}><option value="">Tất cả chủ đề</option>{themes.map((theme) => <option key={theme}>{theme}</option>)}</select>
        <select name="level" defaultValue={filters.level}><option value="">Tất cả mức độ</option><option value="BEGINNER">Cơ bản</option><option value="INTERMEDIATE">Trung cấp</option><option value="ADVANCED">Nâng cao</option></select>
        <select name="status" defaultValue={filters.status}><option value="">Tất cả trạng thái</option><option value="PUBLISHED">Đã xuất bản</option><option value="DRAFT">Đang ẩn</option></select>
        <select name="sort" defaultValue={filters.sort || "newest"} aria-label="Sắp xếp"><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option><option value="views">Lượt xem cao</option><option value="title">Tên A–Z</option></select>
        <button type="submit">Lọc chart</button><Link href="/admin/charts">Xóa lọc</Link>
    </Form><section className="admin-panel">{result ? <AdminChartManager result={result} filters={filters}/> : "Không tải được thư viện Chart. Hãy áp dụng migration 202611250006_chart_library_management.sql sau các migration 004 và 005, rồi kiểm tra cấu hình Supabase."}</section></main>;
}
