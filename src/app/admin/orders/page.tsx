import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminOrders } from "@/services/admin.service";
import { OrderStatusForm } from "@/components/admin/admin-controls";
import Link from "next/link";

export const dynamic = "force-dynamic";
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const states: Record<string, string> = { PENDING: "Chờ xác nhận", CONFIRMED: "Đã xác nhận", SHIPPING: "Đang giao", COMPLETED: "Hoàn thành", CANCELLED: "Đã hủy" };
export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin(); const params = await searchParams; const requestedPage = Number(params.page ?? 1); const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1; let result;
  try { result = await getAdminOrders(page); } catch { result = null; }
  return <main className="admin-page"><h1>Quản lý đơn hàng</h1><p className="admin-muted">Cập nhật trạng thái; đơn hàng và lịch sử chi tiết không bị xóa.</p>
    {!result ? <section className="admin-panel">Không tải được đơn hàng. Kiểm tra cấu hình Supabase server.</section> : result.data.length ? <section className="admin-panel"><table className="admin-table"><thead><tr><th>Mã đơn / thời gian</th><th>Người nhận</th><th>Thanh toán</th><th>Tổng tiền</th><th>Trạng thái</th></tr></thead><tbody>{result.data.map((order) => <FragmentOrder key={order.id} order={order}/>)}</tbody></table><div className="admin-pagination"><span>Trang {result.page} / {Math.max(1, Math.ceil(result.total / result.pageSize))} · {result.total} đơn</span>{result.page > 1 ? <Link href={`/admin/orders?page=${result.page - 1}`}>← Mới hơn</Link> : null}{result.page * result.pageSize < result.total ? <Link href={`/admin/orders?page=${result.page + 1}`}>Cũ hơn →</Link> : null}</div></section> : <section className="admin-panel">Chưa có đơn hàng.</section>}
  </main>;
}

function FragmentOrder({ order }: { order: NonNullable<Awaited<ReturnType<typeof getAdminOrders>>>["data"][number] }) {
  return <><tr><td><strong>{order.order_code}</strong><br/><small>{new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(order.created_at))}</small><details><summary>{order.items.length} sản phẩm</summary><ul>{order.items.map((item) => <li key={item.id}>{item.product_name_snapshot}{item.color ? ` (${item.color})` : ""} × {item.quantity} — {money.format(item.subtotal)}</li>)}</ul></details></td><td>{order.recipient_name}<br/><small>{order.recipient_phone}</small><br/><small>{order.shipping_address}</small></td><td>{order.payment_method === "COD" ? "COD" : "Chuyển khoản"}<br/><small>{order.payment_status}</small></td><td>{money.format(order.total_amount)}</td><td><span className="admin-badge">{states[order.status] ?? order.status}</span><OrderStatusForm id={order.id} status={order.status}/></td></tr></>;
}
