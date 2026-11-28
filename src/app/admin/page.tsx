import { Suspense } from "react";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminDashboardAnalytics, resolveDashboardFilters, type DashboardFilters } from "@/services/admin-dashboard.service";
import styles from "./dashboard.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";

export default async function AdminPage({ searchParams }: { searchParams: SearchParams }) {
  const { user } = await requireAdmin();
  const params = await searchParams;
  const filters = resolveDashboardFilters(first(params.period), first(params.start), first(params.end), first(params.top));
  return <main className="admin-page">
    <header className={styles.pageHeader}>
      <h1>Tổng quan</h1>
    </header>
    <Suspense fallback={<section className="admin-panel" role="status">Đang tải thống kê…</section>}>
      <DashboardData actorId={user.id} filters={filters}/>
    </Suspense>
  </main>;
}

async function DashboardData({ actorId, filters }: { actorId: string; filters: DashboardFilters }) {
  let analytics = null;
  try { analytics = await getAdminDashboardAnalytics(actorId, filters); }
  catch (error) {
    if (!(error instanceof Error && error.message === "DASHBOARD_ANALYTICS_MIGRATION_REQUIRED")) {
      console.error("Admin dashboard unavailable:", error);
    }
  }
  return analytics
    ? <AdminDashboard analytics={analytics} filters={filters}/>
    : <section className="admin-panel" role="alert"><h2>Chưa tải được thống kê</h2><p>Kiểm tra kết nối Supabase và migration 202611250008_admin_dashboard_analytics.sql.</p></section>;
}
