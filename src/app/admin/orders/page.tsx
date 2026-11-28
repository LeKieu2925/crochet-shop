import Form from "next/form";
import Link from "next/link";
import { Button, Select, TextInput } from "@mantine/core";
import { AdminOrderQueues } from "@/components/admin/admin-order-queues";
import { AdminOrdersManager } from "@/components/admin/admin-orders-manager";
import { requireAdmin } from "@/lib/auth/permissions";
import { orderLabels, orderStatuses, paymentLabels, paymentStatuses, type PaymentStatus } from "@/lib/order-status";
import { getAdminOrders, getPendingOrderCount, type AdminOrderFilters } from "@/services/admin.service";

export const dynamic = "force-dynamic";
type SearchParams = { page?: string; q?: string; status?: string; payment?: string; from?: string; to?: string; queue?: string };
const managedStatuses = orderStatuses.filter((status) => status !== "PENDING");
const dateOnly = (value?: string) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : undefined;
};

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const params = await searchParams;
  const managedStatus = managedStatuses.find((status) => status === params.status);
  const pendingView = params.queue !== "managed" && (params.queue === "pending" || !managedStatus);
  const queue = pendingView ? "pending" : "managed";
  const queueHref = pendingView ? "/admin/orders" : "/admin/orders?queue=managed";
  const requestedPage = Number(params.page ?? 1);
  const filters: AdminOrderFilters = {
    queue,
    page: Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
    query: typeof params.q === "string" ? params.q.trim().slice(0, 100) || undefined : undefined,
    status: pendingView ? undefined : managedStatus,
    paymentStatus: paymentStatuses.includes(params.payment as PaymentStatus) ? params.payment as PaymentStatus : undefined,
    fromDate: dateOnly(params.from),
    toDate: dateOnly(params.to),
  };
  if (filters.fromDate && filters.toDate && filters.fromDate > filters.toDate) [filters.fromDate, filters.toDate] = [filters.toDate, filters.fromDate];
  const [result, pendingCount] = await Promise.all([
    getAdminOrders(filters).catch(() => null),
    getPendingOrderCount().catch(() => null),
  ]);
  const pageCount = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  const pageHref = (page: number) => {
    const query = new URLSearchParams();
    query.set("queue", queue);
    if (filters.query) query.set("q", filters.query);
    if (filters.status) query.set("status", filters.status);
    if (filters.paymentStatus) query.set("payment", filters.paymentStatus);
    if (filters.fromDate) query.set("from", filters.fromDate);
    if (filters.toDate) query.set("to", filters.toDate);
    query.set("page", String(page));
    return `/admin/orders?${query.toString()}`;
  };

  return <main className="admin-page">
    <h1>Quản lý đơn hàng</h1>
    <AdminOrderQueues pendingView={pendingView} pendingCount={pendingCount} />
    <Form key={JSON.stringify(filters)} action="/admin/orders" className="admin-order-filters">
      <TextInput name="q" label="Tìm đơn hàng" placeholder="Mã đơn, tên hoặc số điện thoại" defaultValue={filters.query}/>
      <input type="hidden" name="queue" value={queue} />
      {!pendingView && <Select name="status" label="Trạng thái đơn" placeholder="Tất cả" clearable data={managedStatuses.map((value) => ({ value, label: orderLabels[value] }))} defaultValue={filters.status}/>}
      <Select name="payment" label="Trạng thái thanh toán" placeholder="Tất cả" clearable data={paymentStatuses.map((value) => ({ value, label: paymentLabels[value] }))} defaultValue={filters.paymentStatus}/>
      <TextInput name="from" type="date" label="Từ ngày" defaultValue={filters.fromDate}/>
      <TextInput name="to" type="date" label="Đến ngày" defaultValue={filters.toDate}/>
      <Button type="submit">Lọc đơn hàng</Button>
      <Link href={queueHref} className="admin-button-secondary">Xóa bộ lọc</Link>
    </Form>
    {!result ? <section className="admin-panel">Không tải được đơn hàng. Kiểm tra cấu hình Supabase và migration lịch sử đơn hàng.</section> : result.data.length ? <>
      {!result.historyAvailable ? <section className="admin-panel" role="status">Danh sách và chi tiết vẫn xem được. Cần áp dụng hai migration đơn hàng trên Supabase để bật cập nhật trạng thái, thanh toán và ghi lịch sử.</section> : null}
      <AdminOrdersManager orders={result.data} historyAvailable={result.historyAvailable}/>
      <div className="admin-pagination"><span>Trang {result.page} / {pageCount} · {result.total} đơn hàng</span>{result.page > 1 ? <Link href={pageHref(result.page - 1)}>← Trước</Link> : null}{result.page < pageCount ? <Link href={pageHref(result.page + 1)}>Tiếp →</Link> : null}</div>
    </> : <section className="admin-panel">Không tìm thấy đơn hàng phù hợp.</section>}
  </main>;
}
