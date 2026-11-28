import { AdminUserManager } from "@/components/admin/admin-user-manager";
import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminUsers, type AdminUserFilters } from "@/services/admin.service";

export const dynamic = "force-dynamic";
type SearchParams = { page?: string; q?: string; role?: string; active?: string };

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { user } = await requireAdmin();
  const params = await searchParams;
  const requestedPage = Number(params.page ?? 1);
  const role = params.role === "ADMIN" || params.role === "USER" ? params.role : undefined;
  const active = params.active === "active" ? true : params.active === "inactive" ? false : undefined;
  const filters: AdminUserFilters = {
    page: Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
    query: params.q?.trim().slice(0, 100) || undefined,
    role,
    active,
  };

  let result;
  try { result = await getAdminUsers(filters); } catch (error) {
    console.error("Could not load Admin user management data:", error);
    result = null;
  }

  return <main className="admin-page">
    <h1>Quản lý người dùng</h1>
    {!result ? <section className="admin-panel">Không tải được danh sách tài khoản. Kiểm tra cấu hình Supabase server và quyền Supabase Auth Admin.</section> : <AdminUserManager
      users={result.data}
      page={result.page}
      pageCount={result.pageCount}
      total={result.total}
      query={filters.query ?? ""}
      role={role ?? ""}
      active={active === undefined ? "" : active ? "active" : "inactive"}
      actorId={user.id}
    />}
  </main>;
}
