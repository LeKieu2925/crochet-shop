import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type DashboardPeriod = "today" | "7d" | "30d" | "month" | "year" | "custom";
export type DashboardFilters = { period: DashboardPeriod; startDate: string; endDate: string; top: 5 | 10 };

export type DashboardAnalytics = {
  summary: {
    revenue: number; orderCount: number; unitsSold: number; customerCount: number;
    averageOrderValue: number; pendingCount: number; completedCount: number; cancelledCount: number;
    newCustomerCount: number; buyingCustomerCount: number; previousRevenue: number;
    revenueChangePercent: number | null; previousOrderCount: number; orderChangePercent: number | null;
  };
  trend: { label: string; revenue: number; order_count: number }[];
  statuses: { status: string; count: number }[];
  payments: { method: string; count: number }[];
  categories: { id: string; name: string; units: number; revenue: number }[];
  topProducts: ProductSales[];
  highestRevenueProduct: ProductSales | null;
  slowProducts: ProductSales[];
  lowStockProducts: { id: string; name: string; stock: number }[];
  outOfStockProducts: { id: string; name: string; stock: number }[];
  topCustomers: { id: string; name: string; order_count: number; spend: number }[];
  recentOrders: { id: string; order_code: string; recipient_name: string; status: string; payment_method: string; payment_status: string; total_amount: number; created_at: string }[];
};
type ProductSales = { id: string; name: string; units: number; revenue: number };

const timeZone = "Asia/Ho_Chi_Minh";
const dayMs = 86_400_000;

function localDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function shiftDate(value: string, days: number) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function validDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1900 || year > 9998) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function dateAtStart(value: string) { return new Date(`${value}T00:00:00+07:00`); }

export function resolveDashboardFilters(periodValue?: string, startValue?: string, endValue?: string, topValue?: string, now = new Date()): DashboardFilters {
  const allowed: DashboardPeriod[] = ["today", "7d", "30d", "month", "year", "custom"];
  const period = allowed.includes(periodValue as DashboardPeriod) ? periodValue as DashboardPeriod : "30d";
  const today = localDate(now);
  let startDate = today;
  let endDate = today;
  if (period === "7d") startDate = shiftDate(today, -6);
  else if (period === "30d") startDate = shiftDate(today, -29);
  else if (period === "month") startDate = `${today.slice(0, 7)}-01`;
  else if (period === "year") startDate = `${today.slice(0, 4)}-01-01`;
  else if (period === "custom" && validDate(startValue) && validDate(endValue) && startValue <= endValue) {
    startDate = startValue;
    endDate = endValue;
  } else if (period === "custom") {
    return resolveDashboardFilters("30d", undefined, undefined, topValue, now);
  }

  const days = (Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / dayMs + 1;
  if (days > 366) return resolveDashboardFilters("30d", undefined, undefined, topValue, now);
  return { period, startDate, endDate, top: topValue === "10" ? 10 : 5 };
}

export async function getAdminDashboardAnalytics(actorId: string, filters: DashboardFilters): Promise<DashboardAnalytics> {
  const start = dateAtStart(filters.startDate);
  const end = dateAtStart(shiftDate(filters.endDate, 1));
  const previousStart = new Date(start.getTime() - (end.getTime() - start.getTime()));
  const bucket = (end.getTime() - start.getTime()) > 90 * dayMs ? "month" : "day";
  const { data, error } = await createAdminClient().rpc("admin_dashboard_analytics", {
    p_actor_id: actorId,
    p_start_at: start.toISOString(),
    p_end_at: end.toISOString(),
    p_previous_start_at: previousStart.toISOString(),
    p_previous_end_at: start.toISOString(),
    p_bucket: bucket,
    p_top_n: filters.top,
  });
  if (error || !data) {
    const message = error?.message ?? "empty result";
    if (error?.code === "PGRST202" || /admin_dashboard_analytics.*schema cache|schema cache.*admin_dashboard_analytics|could not find the function public\.admin_dashboard_analytics/i.test(message)) {
      throw new Error("DASHBOARD_ANALYTICS_MIGRATION_REQUIRED");
    }
    console.error("Admin dashboard analytics query failed:", message);
    throw new Error("Không thể tải thống kê Dashboard từ CSDL.");
  }
  return data as unknown as DashboardAnalytics;
}
