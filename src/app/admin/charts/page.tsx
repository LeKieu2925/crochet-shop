import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminCharts } from "@/services/admin.service";
import { ContentStatus, LearningEditor } from "@/components/admin/admin-controls";

export const dynamic = "force-dynamic";
export default async function AdminChartsPage() {
  await requireAdmin(); let items;
  try { items = await getAdminCharts(); } catch { items = null; }
  return <main className="admin-page"><h1>Quản lý thư viện Chart</h1><p className="admin-muted">Chart, video, nguyên liệu và hướng dẫn được lưu theo schema hiện tại.</p>
    {!items ? <section className="admin-panel">Không tải được Chart. Kiểm tra cấu hình Supabase server.</section> : <><section className="admin-panel"><h2>Tạo Chart</h2><LearningEditor kind="chart"/></section><section className="admin-panel"><h2>Chart ({items.length})</h2>{items.length ? <div className="admin-items">{items.map((item) => <article className="admin-item" key={item.id}><strong>{item.title}</strong> <span className="admin-badge">{item.is_published ? "Đã xuất bản" : "Bản nháp"}</span><details><summary>Chỉnh sửa Chart</summary><LearningEditor kind="chart" item={item}/></details><ContentStatus kind="chart" id={item.id} published={item.is_published}/></article>)}</div> : <p>Chưa có Chart.</p>}</section></>}
  </main>;
}
