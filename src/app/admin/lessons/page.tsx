import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminLessons } from "@/services/admin.service";
import { ContentStatus, LearningEditor } from "@/components/admin/admin-controls";

export const dynamic = "force-dynamic";
export default async function AdminLessonsPage() {
  await requireAdmin(); let items;
  try { items = await getAdminLessons(); } catch { items = null; }
  return <main className="admin-page"><h1>Quản lý bài hướng dẫn</h1><p className="admin-muted">Nội dung được lưu trong bảng lessons. Ẩn bài sẽ giữ nguyên dữ liệu và lượt yêu thích.</p>
    {!items ? <section className="admin-panel">Không tải được bài hướng dẫn. Kiểm tra cấu hình Supabase server.</section> : <><section className="admin-panel"><h2>Tạo bài hướng dẫn</h2><LearningEditor kind="lesson"/></section><section className="admin-panel"><h2>Bài hướng dẫn ({items.length})</h2>{items.length ? <div className="admin-items">{items.map((item) => <article className="admin-item" key={item.id}><strong>{item.title}</strong> <span className="admin-badge">{item.is_published ? "Đã xuất bản" : "Bản nháp"}</span><details><summary>Chỉnh sửa nội dung</summary><LearningEditor kind="lesson" item={item}/></details><ContentStatus kind="lesson" id={item.id} published={item.is_published}/></article>)}</div> : <p>Chưa có bài hướng dẫn.</p>}</section></>}
  </main>;
}
