import Link from "next/link";
import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminDashboard } from "@/services/admin.service";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const status: Record<string, string> = { PENDING: "Chờ xác nhận", CONFIRMED: "Đã xác nhận", SHIPPING: "Đang giao", COMPLETED: "Hoàn thành", CANCELLED: "Đã hủy" };

export default async function AdminPage() {
  await requireAdmin();
  let dashboard;
  try { dashboard = await getAdminDashboard(); } catch { dashboard = null; }
  return <main className="admin-page">
    <h1>Tổng quan cửa hàng</h1><p className="admin-muted">Số liệu được truy vấn trực tiếp từ cơ sở dữ liệu.</p>
    {!dashboard ? <section className="admin-panel"><h2>Chưa tải được số liệu</h2><p>Kiểm tra kết nối Supabase và cấu hình khóa bí mật server. Không có dữ liệu mẫu được hiển thị.</p></section> : <>
      <section className="admin-grid">
        <Metric label="Đơn hàng" value={dashboard.orderCount} href="/admin/orders"/><Metric label="Đang chờ xử lý" value={dashboard.pendingCount} href="/admin/orders"/><Metric label="Doanh thu đã hoàn thành" value={money.format(dashboard.completedRevenue)}/><Metric label="Khách hàng" value={dashboard.userCount} href="/admin/users"/><Metric label="Sản phẩm" value={dashboard.productCount} href="/admin/products"/><Metric label="Danh mục" value={dashboard.categoryCount} href="/admin/categories"/><Metric label="Bài hướng dẫn" value={dashboard.lessonCount} href="/admin/lessons"/><Metric label="Chart" value={dashboard.chartCount} href="/admin/charts"/>
      </section>
      <section className="admin-panel"><h2>Đơn hàng gần đây</h2>{dashboard.recentOrders.length ? <table className="admin-table"><thead><tr><th>Mã đơn</th><th>Thời gian</th><th>Trạng thái</th><th>Tổng tiền</th></tr></thead><tbody>{dashboard.recentOrders.map((order) => <tr key={order.id}><td><Link href="/admin/orders">{order.order_code}</Link></td><td>{new Date(order.created_at).toLocaleString("vi-VN")}</td><td>{status[order.status] ?? order.status}</td><td>{money.format(order.total_amount)}</td></tr>)}</tbody></table> : <p>Chưa có đơn hàng.</p>}</section>
    </>}
  </main>;
}

function Metric({ label, value, href }: { label: string; value: string | number; href?: string }) { return <div className="admin-card"><span>{label}</span><strong>{href ? <Link href={href}>{value}</Link> : value}</strong></div>; }
