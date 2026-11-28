import Form from "next/form";
import Link from "next/link";
import { AdminVideoManager } from "@/components/admin/admin-video-manager";
import { requireAdmin } from "@/lib/auth/permissions";
import { getTutorialVideoUploadLimitMb } from "@/lib/supabase/media-storage";
import { getAdminTutorialVideos } from "@/services/admin.service";
import styles from "./admin-videos.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const topics = ["Thú bông", "Túi xách", "Hoa len", "Quần áo", "Phụ kiện"];
const levels = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
const statuses = ["DRAFT", "PUBLISHED", "HIDDEN"];

export default async function AdminVideosPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const value = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  const filters = { query: value("q"), topic: value("topic"), level: value("level"), status: value("status") };
  const page = Math.max(1, Number.parseInt(value("page"), 10) || 1);
  let result: Awaited<ReturnType<typeof getAdminTutorialVideos>> | null = null;
  try {
    result = await getAdminTutorialVideos({
      page,
      query: filters.query,
      topic: topics.includes(filters.topic) ? filters.topic : undefined,
      level: levels.includes(filters.level) ? filters.level as "BEGINNER" | "INTERMEDIATE" | "ADVANCED" : undefined,
      status: statuses.includes(filters.status) ? filters.status as "DRAFT" | "PUBLISHED" | "HIDDEN" : undefined,
    });
  } catch (error) {
    console.error("Admin tutorial video list failed:", error);
  }

  return <main className="admin-page">
    <header className={styles.header}><h1>Quản lý video hướng dẫn</h1></header>
    <Form key={JSON.stringify(filters)} className={styles.filters} action="/admin/videos">
      <input className={styles.search} name="q" defaultValue={filters.query} placeholder="Tìm theo tiêu đề..." aria-label="Tìm video theo tiêu đề" />
      <select name="topic" defaultValue={filters.topic}><option value="">Tất cả chủ đề</option>{topics.map((topic) => <option key={topic}>{topic}</option>)}</select>
      <select name="level" defaultValue={filters.level}><option value="">Tất cả cấp độ</option><option value="BEGINNER">Cơ bản</option><option value="INTERMEDIATE">Trung cấp</option><option value="ADVANCED">Nâng cao</option></select>
      <select name="status" defaultValue={filters.status}><option value="">Tất cả trạng thái</option><option value="DRAFT">Bản nháp</option><option value="PUBLISHED">Đã xuất bản</option><option value="HIDDEN">Đã ẩn</option></select>
      <button type="submit">Lọc video</button><Link href="/admin/videos">Xóa lọc</Link>
    </Form>
    {!result ? <section className="admin-panel">Không tải được dữ liệu video. Hãy áp dụng migration `202611250005_tutorial_media.sql` và kiểm tra cấu hình Supabase.</section> : <section className="admin-panel"><AdminVideoManager videos={result.data} page={result.page} pageCount={result.pageCount} total={result.total} filters={filters} uploadLimitMb={getTutorialVideoUploadLimitMb()}/></section>}
  </main>;
}
