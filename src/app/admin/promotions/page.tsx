import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminPromotions } from "@/services/admin.service";
import { PromotionEditor, PromotionStatus } from "@/components/admin/admin-controls";

export const dynamic = "force-dynamic";
export default async function AdminPromotionsPage() {
  await requireAdmin(); let items;
  try { items = await getAdminPromotions(); } catch { items = null; }
  return <main className="admin-page"><h1>Quản lý chương trình khuyến mãi</h1><p className="admin-muted">Thời hạn và lượt sử dụng được lấy từ CSDL. Ngừng mã sẽ giữ lại đơn hàng và thông tin chương trình.</p>
    {!items ? <section className="admin-panel">Không tải được khuyến mãi. Kiểm tra cấu hình Supabase server.</section> : <><section className="admin-panel"><h2>Tạo mã khuyến mãi</h2><PromotionEditor/></section><section className="admin-panel"><h2>Chương trình ({items.length})</h2>{items.length ? <div className="admin-items">{items.map((item) => <article className="admin-item" key={item.id}><strong>{item.code}</strong> — {item.name} <span className="admin-badge">{item.is_active ? "Đang hoạt động" : "Đã ngừng"}</span><p className="admin-muted">Đã dùng {item.usage_count}{item.usage_limit === null ? "" : ` / ${item.usage_limit}`} · {new Date(item.starts_at).toLocaleDateString("vi-VN")} – {new Date(item.ends_at).toLocaleDateString("vi-VN")}</p><details><summary>Chỉnh sửa</summary><PromotionEditor item={item}/></details><PromotionStatus id={item.id} active={item.is_active}/></article>)}</div> : <p>Chưa có chương trình khuyến mãi.</p>}</section></>}
  </main>;
}
