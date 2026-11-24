import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminCharts, getAdminLessons } from "@/services/admin.service";
import { LearningEditor } from "@/components/admin/admin-controls";

export const dynamic = "force-dynamic";
export default async function AdminVideosPage() {
  await requireAdmin(); let lessons, charts;
  try { [lessons, charts] = await Promise.all([getAdminLessons(), getAdminCharts()]); } catch { lessons = null; charts = null; }
  const videos = [...(lessons ?? []).filter((item) => item.video_url).map((item) => ({ kind: "lesson" as const, item })), ...(charts ?? []).filter((item) => item.video_url).map((item) => ({ kind: "chart" as const, item }))];
  return <main className="admin-page"><h1>Quản lý video</h1><p className="admin-muted">Schema không có bảng video riêng; URL video thuộc bài hướng dẫn hoặc Chart. Chỉnh sửa video tại nội dung tương ứng.</p>
    {!lessons || !charts ? <section className="admin-panel">Không tải được dữ liệu video. Kiểm tra cấu hình Supabase server.</section> : videos.length ? <section className="admin-panel"><table className="admin-table"><thead><tr><th>Tiêu đề</th><th>Loại</th><th>URL</th><th>Nội dung</th></tr></thead><tbody>{videos.map(({ kind, item }) => <tr key={`${kind}-${item.id}`}><td>{item.title}</td><td>{kind === "lesson" ? "Bài hướng dẫn" : "Chart"}</td><td><a href={item.video_url!} target="_blank" rel="noreferrer">Mở video</a></td><td><details><summary>Chỉnh sửa video</summary><LearningEditor kind={kind} item={item}/></details></td></tr>)}</tbody></table></section> : <section className="admin-panel">Chưa có video. Thêm URL video trong phần chỉnh sửa bài hướng dẫn hoặc Chart.</section>}
  </main>;
}
