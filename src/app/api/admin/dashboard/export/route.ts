import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminDashboardAnalytics, resolveDashboardFilters } from "@/services/admin-dashboard.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function cell(value: unknown) {
  let text = String(value ?? "");
  if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  const { user } = await requireAdmin();
  const params = new URL(request.url).searchParams;
  const filters = resolveDashboardFilters(params.get("period") ?? undefined, params.get("start") ?? undefined, params.get("end") ?? undefined, params.get("top") ?? undefined);
  const data = await getAdminDashboardAnalytics(user.id, filters);
  const summary = data.summary;
  const rows: unknown[][] = [
    ["Báo cáo Dashboard Crochet Shop"],
    ["Kỳ", filters.period], ["Từ ngày", filters.startDate], ["Đến ngày", filters.endDate],
    ["Doanh thu (VND)", summary.revenue], ["Đơn hàng", summary.orderCount], ["Sản phẩm đã bán", summary.unitsSold],
    ["Khách hàng", summary.customerCount], ["Giá trị đơn trung bình (VND)", summary.averageOrderValue],
    ["Đang xử lý", summary.pendingCount], ["Hoàn thành", summary.completedCount], ["Đã hủy", summary.cancelledCount],
    ["Khách hàng mới", summary.newCustomerCount], ["Khách đã mua", summary.buyingCustomerCount], [],
    ["Doanh thu kỳ trước (VND)", summary.previousRevenue], ["Tăng giảm doanh thu (%)", summary.revenueChangePercent ?? "Chưa có kỳ trước"],
    ["Đơn hàng kỳ trước", summary.previousOrderCount], ["Tăng giảm số đơn (%)", summary.orderChangePercent ?? "Chưa có kỳ trước"], [],
    ["Doanh thu theo thời gian"], ["Thời gian", "Doanh thu (VND)", "Số đơn"],
    ...data.trend.map((row) => [row.label, row.revenue, row.order_count]), [],
    ["Trạng thái đơn hàng"], ["Trạng thái", "Số đơn"],
    ...data.statuses.map((row) => [row.status, row.count]), [],
    ["Doanh thu theo danh mục (sau giảm, chưa gồm phí giao hàng)"], ["Danh mục", "Sản phẩm bán", "Doanh thu (VND)"],
    ...data.categories.map((row) => [row.name, row.units, row.revenue]), [],
    ["Sản phẩm bán chạy"], ["Sản phẩm", "Số lượng", "Doanh thu sản phẩm (VND)"],
    ...data.topProducts.map((row) => [row.name, row.units, row.revenue]), [],
    ["Sản phẩm bán chậm (tối đa 2 sản phẩm trong kỳ)"], ["Sản phẩm", "Số lượng", "Doanh thu sản phẩm (VND)"],
    ...data.slowProducts.map((row) => [row.name, row.units, row.revenue]), [],
    ["Sản phẩm sắp hết hàng"], ["Sản phẩm", "Tồn kho"],
    ...data.lowStockProducts.map((row) => [row.name, row.stock]), [],
    ["Sản phẩm hết hàng"], ["Sản phẩm", "Tồn kho"],
    ...data.outOfStockProducts.map((row) => [row.name, row.stock]), [],
    ["Khách hàng chi tiêu cao"], ["Khách hàng", "Số đơn hoàn tất/đã thanh toán", "Chi tiêu (VND)"],
    ...data.topCustomers.map((row) => [row.name, row.order_count, row.spend]), [],
    ["Phương thức thanh toán"], ["Phương thức", "Số đơn"],
    ...data.payments.map((row) => [row.method, row.count]),
  ];
  const csv = `\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="crochet-shop-dashboard-${filters.startDate}-${filters.endDate}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
