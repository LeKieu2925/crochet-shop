import Form from "next/form";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminLessons } from "@/services/admin.service";
import { AdminTutorialManager } from "@/components/admin/admin-tutorial-manager";
import styles from "./admin-lessons.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const topics = ["Thú bông", "Túi xách", "Hoa len", "Quần áo", "Phụ kiện"];

export default async function AdminLessonsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const value = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  const filters = { query: value("q"), topic: value("topic"), status: value("status") };
  const page = Math.max(1, Number.parseInt(value("page"), 10) || 1);
  let result: Awaited<ReturnType<typeof getAdminLessons>> | null = null;
  try {
    result = await getAdminLessons({ ...filters, page, status: ["DRAFT", "PUBLISHED", "HIDDEN"].includes(filters.status) ? filters.status as "DRAFT" | "PUBLISHED" | "HIDDEN" : undefined, topic: topics.includes(filters.topic) ? filters.topic : undefined });
  } catch (error) {
    console.error("Admin tutorial list failed:", error);
  }

  return <main className="admin-page">
    <header className={styles.header}><h1>Quản lý bài hướng dẫn</h1></header>
    <Form key={JSON.stringify(filters)} className={styles.filters} action="/admin/lessons">
      <input className={styles.search} name="q" defaultValue={filters.query} placeholder="Tìm theo tiêu đề..." aria-label="Tìm bài hướng dẫn" />
      <select name="topic" aria-label="Phân loại" defaultValue={filters.topic}><option value="">Tất cả phân loại</option>{topics.map((topic) => <option key={topic}>{topic}</option>)}</select>
      <select name="status" defaultValue={filters.status}><option value="">Tất cả trạng thái</option><option value="DRAFT">Bản nháp</option><option value="PUBLISHED">Đã xuất bản</option><option value="HIDDEN">Đã ẩn</option></select>
      <button type="submit">Lọc bài</button>
      <Link href="/admin/lessons">Xóa lọc</Link>
    </Form>
    {!result ? <section className="admin-panel">Không tải được bài hướng dẫn. Kiểm tra migration và cấu hình Supabase phía máy chủ.</section> : <section className="admin-panel"><AdminTutorialManager lessons={result.data} page={result.page} pageCount={result.pageCount} total={result.total} filters={filters}/></section>}
  </main>;
}
