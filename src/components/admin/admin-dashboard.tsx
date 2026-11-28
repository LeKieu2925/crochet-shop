"use client";

import Form from "next/form";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BarChart, LineChart, PieChart } from "@mantine/charts";
import { Badge, Button, Card, Group, Table, Text, Title } from "@mantine/core";
import type { DashboardAnalytics, DashboardFilters } from "@/services/admin-dashboard.service";
import styles from "@/app/admin/dashboard.module.css";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("vi-VN");
const statusNames: Record<string, string> = { PENDING: "Chờ xác nhận", CONFIRMED: "Đã xác nhận", PREPARING: "Đang chuẩn bị", SHIPPING: "Đang giao", COMPLETED: "Hoàn thành", CANCELLED: "Đã hủy" };
const methodNames: Record<string, string> = { COD: "COD", BANK_TRANSFER: "Chuyển khoản" };
const statusColors: Record<string, string> = { PENDING: "yellow.6", CONFIRMED: "blue.6", PREPARING: "cyan.6", SHIPPING: "indigo.6", COMPLETED: "green.6", CANCELLED: "red.6" };
const periodNames = { today: "Hôm nay", "7d": "7 ngày gần nhất", "30d": "30 ngày gần nhất", month: "Tháng này", year: "Năm nay", custom: "Khoảng tùy chỉnh" };

export function AdminDashboard({ analytics, filters }: { analytics: DashboardAnalytics; filters: DashboardFilters }) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const exportUrl = `/api/admin/dashboard/export?period=${filters.period}&start=${filters.startDate}&end=${filters.endDate}&top=${filters.top}`;

  useEffect(() => {
    const timer = window.setInterval(() => startTransition(() => router.refresh()), 60_000);
    return () => window.clearInterval(timer);
  }, [router]);

  const summary = analytics.summary;
  const statusData = analytics.statuses.filter((item) => item.count > 0).map((item) => ({ name: statusNames[item.status] ?? item.status, value: item.count, color: statusColors[item.status] ?? "gray.6" }));
  const paymentData = analytics.payments.filter((item) => item.count > 0).map((item) => ({ name: methodNames[item.method] ?? item.method, value: item.count, color: item.method === "COD" ? "blue.6" : "violet.6" }));
  const trendRevenue = analytics.trend.map((item) => ({ label: item.label, revenue: Number(item.revenue) }));
  const trendOrders = analytics.trend.map((item) => ({ label: item.label, orderCount: Number(item.order_count) }));
  const categoryData = analytics.categories.map((item) => ({ category: item.name, revenue: Number(item.revenue) }));
  const kpis: { label: string; value: string; change?: number | null; caption?: string }[] = [
    { label: "Doanh thu", value: money.format(summary.revenue), change: summary.revenueChangePercent, caption: "Đơn hoàn thành và đã thanh toán" },
    { label: "Đơn hàng", value: number.format(summary.orderCount), change: summary.orderChangePercent },
    { label: "Sản phẩm đã bán", value: number.format(summary.unitsSold), caption: "Đơn hoàn thành, đã thanh toán" },
    { label: "Tổng khách hàng", value: number.format(summary.customerCount) },
    { label: "Giá trị đơn trung bình", value: money.format(summary.averageOrderValue), caption: "Đơn hoàn thành, đã thanh toán" },
    { label: "Đang xử lý", value: number.format(summary.pendingCount), caption: "Chờ xác nhận, xác nhận hoặc chuẩn bị" },
    { label: "Đơn hoàn thành", value: number.format(summary.completedCount) },
    { label: "Đơn đã hủy", value: number.format(summary.cancelledCount) },
    { label: "Khách hàng mới", value: number.format(summary.newCustomerCount) },
    { label: "Khách đã mua", value: number.format(summary.buyingCustomerCount), caption: "Có đơn hoàn thành và đã thanh toán" },
  ];

  return <div className={styles.dashboard}>
    <Form key={JSON.stringify(filters)} className={styles.filters} action="/admin" onSubmit={(event) => {
      event.preventDefault();
      const params = new URLSearchParams();
      for (const [key, value] of new FormData(event.currentTarget)) {
        if (typeof value === "string" && value) params.set(key, value);
      }
      startTransition(() => router.push(`/admin?${params}`, { scroll: false }));
    }}>
      <label>Kỳ thống kê<select suppressHydrationWarning name="period" defaultValue={filters.period} onChange={(event) => { const custom = document.getElementById("dashboard-custom-dates"); if (custom) custom.hidden = event.currentTarget.value !== "custom"; }}>
        {Object.entries(periodNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <div id="dashboard-custom-dates" className={styles.customDates} hidden={filters.period !== "custom"}>
        <label>Từ ngày<input name="start" type="date" defaultValue={filters.startDate}/></label>
        <label>Đến ngày<input name="end" type="date" defaultValue={filters.endDate}/></label>
      </div>
      <label>Top sản phẩm<select suppressHydrationWarning name="top" defaultValue={String(filters.top)}><option value="5">Top 5</option><option value="10">Top 10</option></select></label>
      <Group className={styles.filterActions} gap="sm" wrap="nowrap">
        <Button suppressHydrationWarning className={`${styles.actionButton} ${styles.applyButton}`} type="submit">Áp dụng</Button>
        <Button className={`${styles.actionButton} ${styles.exportButton}`} component="a" href={exportUrl} download>Xuất CSV</Button>
        <Button suppressHydrationWarning className={`${styles.actionButton} ${styles.refreshButton}`} type="button" onClick={() => startTransition(() => router.refresh())} loading={refreshing}>Làm mới</Button>
      </Group>
      <Text className={styles.updated} size="sm" c="dimmed" aria-live="polite">{refreshing ? "Đang cập nhật…" : `${filters.startDate} – ${filters.endDate}`}</Text>
    </Form>

    <section aria-label="Chỉ số tổng quan" className={styles.kpis}>
      {kpis.map((item) => <Card key={item.label} className={styles.kpi} padding="md" radius="md" withBorder>
        <Text size="sm" c="dimmed">{item.label}</Text><Title order={3} className={styles.kpiValue}>{item.value}</Title>
        {item.change !== undefined ? <Badge color={item.change === null ? "gray" : item.change >= 0 ? "green" : "red"} variant="light">{item.change === null ? "Chưa có kỳ trước" : `${item.change > 0 ? "+" : ""}${item.change}% so với kỳ trước`}</Badge> : null}
        {item.caption ? <Text size="xs" c="dimmed" mt={6}>{item.caption}</Text> : null}
      </Card>)}
    </section>

    <section className={styles.chartGrid} aria-label="Biểu đồ thống kê">
      <Card className={styles.panel} padding="md" radius="md" withBorder><Title order={2}>Doanh thu theo thời gian</Title><Text size="xs" c="dimmed" mb="sm">Đơn hoàn thành và đã thanh toán · VND</Text>
        {trendRevenue.some((item) => item.revenue > 0) ? <LineChart h={280} data={trendRevenue} dataKey="label" series={[{ name: "revenue", color: "blue.6" }]} valueFormatter={(value) => money.format(value)} withTooltip/> : <Empty/>}
      </Card>
      <Card className={styles.panel} padding="md" radius="md" withBorder><Title order={2}>Số đơn hàng theo thời gian</Title><Text size="xs" c="dimmed" mb="sm">Tính theo ngày tạo đơn</Text>
        {trendOrders.some((item) => item.orderCount > 0) ? <BarChart h={280} data={trendOrders} dataKey="label" series={[{ name: "orderCount", color: "teal.6" }]} valueFormatter={(value) => number.format(value)} withTooltip/> : <Empty/>}
      </Card>
      <Card className={styles.panel} padding="md" radius="md" withBorder><Title order={2}>Trạng thái đơn hàng</Title>
        {statusData.length ? <PieChart h={280} data={statusData} withLegend withTooltip tooltipDataSource="segment"/> : <Empty/>}
      </Card>
      <Card className={styles.panel} padding="md" radius="md" withBorder><Title order={2}>Doanh thu theo danh mục</Title><Text size="xs" c="dimmed" mb="sm">Giá trị sản phẩm sau phân bổ giảm giá, không gồm phí giao hàng</Text>
        {categoryData.length ? <BarChart h={280} data={categoryData} dataKey="category" series={[{ name: "revenue", color: "violet.6" }]} valueFormatter={(value) => money.format(value)} withTooltip/> : <Empty/>}
      </Card>
      <Card className={styles.panel} padding="md" radius="md" withBorder><Title order={2}>Phương thức thanh toán</Title>
        {paymentData.length ? <PieChart h={280} data={paymentData} withLegend withTooltip tooltipDataSource="segment"/> : <Empty/>}
      </Card>
    </section>

    <section className={styles.insights}>
      <Card className={styles.panel} padding="md" radius="md" withBorder><Title order={2}>Sản phẩm bán chạy</Title>
        {analytics.topProducts.length ? <DataTable headers={["Sản phẩm", "Đã bán", "Doanh thu sản phẩm"]} rows={analytics.topProducts.map((item) => [item.name, number.format(item.units), money.format(item.revenue)])}/> : <Empty/>}
        <Text size="sm" fw={600} mt="md">Doanh thu cao nhất</Text>{analytics.highestRevenueProduct ? <Text size="sm">{analytics.highestRevenueProduct.name} · {money.format(analytics.highestRevenueProduct.revenue)} · {number.format(analytics.highestRevenueProduct.units)} sản phẩm</Text> : <Text size="sm" c="dimmed">Chưa có sản phẩm trong đơn đủ điều kiện doanh thu.</Text>}
      </Card>
      <Card className={styles.panel} padding="md" radius="md" withBorder><Title order={2}>Sản phẩm bán chậm</Title><Text size="xs" c="dimmed">Tối đa 2 sản phẩm bán ra trong kỳ đang chọn</Text>
        {analytics.slowProducts.length ? <DataTable headers={["Sản phẩm", "Đã bán", "Doanh thu"]} rows={analytics.slowProducts.map((item) => [item.name, number.format(item.units), money.format(item.revenue)])}/> : <Empty message="Không có sản phẩm thuộc ngưỡng bán chậm."/>}
      </Card>
      <Card className={styles.panel} padding="md" radius="md" withBorder><Title order={2}>Tồn kho cần chú ý</Title>
        <Text size="sm" fw={600} mt="sm">Sắp hết (1–5)</Text>{analytics.lowStockProducts.length ? <ul className={styles.inventoryList}>{analytics.lowStockProducts.map((item) => <li key={item.id}>{item.name}<Badge color="orange" variant="light">Còn {item.stock}</Badge></li>)}</ul> : <Text size="sm" c="dimmed">Không có sản phẩm sắp hết hàng.</Text>}
        <Text size="sm" fw={600} mt="md">Đã hết hàng</Text>{analytics.outOfStockProducts.length ? <ul className={styles.inventoryList}>{analytics.outOfStockProducts.map((item) => <li key={item.id}>{item.name}<Badge color="red" variant="light">Hết hàng</Badge></li>)}</ul> : <Text size="sm" c="dimmed">Không có sản phẩm hết hàng.</Text>}
      </Card>
      <Card className={styles.panel} padding="md" radius="md" withBorder><Title order={2}>Khách hàng chi tiêu cao</Title><Text size="xs" c="dimmed">Tổng đơn hoàn thành và đã thanh toán trong kỳ</Text>
        {analytics.topCustomers.length ? <DataTable headers={["Khách hàng", "Đơn đủ điều kiện", "Chi tiêu"]} rows={analytics.topCustomers.map((item) => [item.name, number.format(item.order_count), money.format(item.spend)])}/> : <Empty message="Chưa có khách hàng mua hàng trong kỳ."/>}
      </Card>
    </section>

    <Card className={styles.panel} padding="md" radius="md" withBorder><Group justify="space-between" mb="sm"><Title order={2}>Đơn hàng gần đây</Title><a href="/admin/orders">Quản lý đơn hàng →</a></Group>
      {analytics.recentOrders.length ? <Table.ScrollContainer minWidth={800}><Table striped highlightOnHover><Table.Thead><Table.Tr><Table.Th>Mã đơn</Table.Th><Table.Th>Khách nhận</Table.Th><Table.Th>Ngày đặt</Table.Th><Table.Th>Thanh toán</Table.Th><Table.Th>Trạng thái</Table.Th><Table.Th>Tổng tiền</Table.Th></Table.Tr></Table.Thead><Table.Tbody>{analytics.recentOrders.map((order) => <Table.Tr key={order.id}><Table.Td>{order.order_code}</Table.Td><Table.Td>{order.recipient_name}</Table.Td><Table.Td>{new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(order.created_at))}</Table.Td><Table.Td>{methodNames[order.payment_method] ?? order.payment_method} · {order.payment_status === "PAID" ? "Đã thanh toán" : order.payment_status === "REFUNDED" ? "Đã hoàn tiền" : "Chưa thanh toán"}</Table.Td><Table.Td><Badge color={statusColors[order.status] ?? "gray"} variant="light">{statusNames[order.status] ?? order.status}</Badge></Table.Td><Table.Td>{money.format(Number(order.total_amount))}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer> : <Empty message="Không có đơn hàng trong kỳ đã chọn."/>}
    </Card>
    <Text className={styles.note} size="xs" c="dimmed">Doanh thu là tổng thanh toán của đơn hoàn thành và đã thanh toán, sau giảm giá và gồm phí giao hàng; đây không phải lợi nhuận. Đơn có trạng thái thanh toán hoàn tiền bị loại trừ. Hệ thống hiện lưu thanh toán trong `orders`, chưa có bảng `payments` hoặc dữ liệu hoàn tiền một phần.</Text>
  </div>;
}

function Empty({ message = "Chưa có dữ liệu trong kỳ này." }: { message?: string }) { return <div className={styles.empty} role="status"><Text c="dimmed" size="sm">{message}</Text></div>; }

function DataTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return <Table.ScrollContainer minWidth={440} mt="sm"><Table striped><Table.Thead><Table.Tr>{headers.map((header) => <Table.Th key={header}>{header}</Table.Th>)}</Table.Tr></Table.Thead><Table.Tbody>{rows.map((row, index) => <Table.Tr key={`${row[0]}-${index}`}>{row.map((cell, cellIndex) => <Table.Td key={`${cellIndex}-${cell}`}>{cell}</Table.Td>)}</Table.Tr>)}</Table.Tbody></Table></Table.ScrollContainer>;
}
