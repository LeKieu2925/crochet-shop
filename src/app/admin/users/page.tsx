import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminUsers } from "@/services/admin.service";
import { UserStatus } from "@/components/admin/admin-controls";

export const dynamic = "force-dynamic";
export default async function AdminUsersPage() {
  const { user } = await requireAdmin(); let users;
  try { users = await getAdminUsers(); } catch { users = null; }
  return <main className="admin-page"><h1>Quản lý người dùng</h1><p className="admin-muted">Thông tin đăng nhập do Supabase Auth quản lý; trang này chỉ hiển thị hồ sơ ứng dụng và trạng thái.</p>
    {!users ? <section className="admin-panel">Không tải được tài khoản. Kiểm tra cấu hình Supabase server.</section> : users.length ? <section className="admin-panel"><table className="admin-table"><thead><tr><th>Hồ sơ</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{users.map((profile) => <tr key={profile.id}><td><strong>{profile.full_name}</strong><br/><small>{profile.phone ?? "Chưa có số điện thoại"}</small><br/><small>{profile.id === user.id ? "Tài khoản hiện tại" : profile.id.slice(0, 8)}</small></td><td>{profile.role}</td><td>{profile.is_active ? "Đang hoạt động" : "Đã vô hiệu hóa"}</td><td>{profile.role === "ADMIN" ? <span className="admin-muted">Bảo vệ tài khoản quản trị</span> : <UserStatus id={profile.id} active={profile.is_active}/>}</td></tr>)}</tbody></table></section> : <section className="admin-panel">Chưa có hồ sơ người dùng.</section>}
  </main>;
}
