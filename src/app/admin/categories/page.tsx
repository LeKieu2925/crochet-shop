import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminCategories } from "@/services/admin.service";
import { CategoryEditor, CategoryStatus } from "@/components/admin/admin-controls";

export const dynamic = "force-dynamic";
export default async function AdminCategoriesPage() {
  await requireAdmin(); let items;
  try { items = await getAdminCategories(); } catch { items = null; }
  return <main className="admin-page"><h1>Quản lý danh mục</h1><p className="admin-muted">Danh mục đang được sản phẩm tham chiếu sẽ được ngừng hoạt động thay vì xóa.</p>
    {!items ? <section className="admin-panel">Không thể tải danh mục. Kiểm tra cấu hình Supabase server.</section> : <>
      <section className="admin-panel"><h2>Tạo danh mục</h2><CategoryEditor /></section>
      <section className="admin-panel"><h2>Danh mục ({items.length})</h2>{items.length ? <div className="admin-items">{items.map((item) => <article className="admin-item" key={item.id}><strong>{item.name}</strong> <span className="admin-badge">{item.is_active ? "Đang hoạt động" : "Đã ngừng"}</span><details><summary>Chỉnh sửa</summary><CategoryEditor item={item} /></details><CategoryStatus id={item.id} active={item.is_active} /></article>)}</div> : <p>Chưa có danh mục trong CSDL.</p>}</section>
    </>}
  </main>;
}
