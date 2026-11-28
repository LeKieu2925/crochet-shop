import { Suspense } from "react";
import { Card, Skeleton } from "@mantine/core";
import { RetryDataButton } from "@/components/layout/catalog-navigation";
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
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardData actorId={user.id} filters={filters}/>
    </Suspense>
  </main>;
}

function DashboardSkeleton() {
  return <div className={styles.dashboard} role="status" aria-label="Đang tải thống kê">
    <div className={styles.filters} aria-hidden="true">
      <Skeleton height={44} /><Skeleton height={44} /><Skeleton height={44} />
    </div>
    <div className={styles.kpis} aria-hidden="true">
      {Array.from({ length: 10 }, (_, index) => <Card key={index} className={styles.kpi} padding="md" withBorder>
        <Skeleton height="1rem" width="65%" /><Skeleton height="1.75rem" width="45%" mt="sm" />
      </Card>)}
    </div>
    <div className={styles.chartGrid} aria-hidden="true">
      {[0, 1].map((index) => <Card className={styles.panel} padding="md" withBorder key={index}>
        <Skeleton height="1.5rem" width="60%" /><Skeleton height={280} mt="md" />
      </Card>)}
    </div>
  </div>;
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
    : <section className="admin-panel" role="alert"><h2>Chưa tải được thống kê</h2><p>Kiểm tra kết nối Supabase và migration 202611250008_admin_dashboard_analytics.sql.</p><RetryDataButton /></section>;
}
