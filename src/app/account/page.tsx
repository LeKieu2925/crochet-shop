import { requireSignedInUser } from "@/lib/auth/permissions";
import {
  FavoriteList,
  PasswordForm,
  ProfileForm,
  SignOutButton,
} from "@/components/account/account-forms";
import { getFavoriteItems, getRecentOrders } from "@/services/account.service";
import styles from "./account.module.css";

const orderStatusLabels: Record<string, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PREPARING: "Đang chuẩn bị",
  SHIPPING: "Đang giao",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};

const currency = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { supabase, user, profile } = await requireSignedInUser();
  const params = await searchParams;
  const [orders, favorites] = await Promise.all([
    getRecentOrders(supabase, user.id),
    getFavoriteItems(supabase, user.id),
  ]);
  const displayName = profile.full_name?.trim() || "Tài khoản của bạn";
  const initial = Array.from((profile.full_name?.trim() || user.email || "C").toLocaleUpperCase("vi"))[0];

  return (
    <main className={styles.page}>
      <header className={styles.accountHeader}>
        <div className={styles.profileSummary}>
          <span className={styles.profileInitial} aria-hidden="true">{initial}</span>
          <div className={styles.profileDetails}>
            <h1 className={styles.heading}>{displayName}</h1>
            <div className={styles.identity}>
              <p className={styles.email}>{user.email}</p>
              <span className={`${styles.roleBadge} ${profile.role === "ADMIN" ? styles.adminRole : styles.userRole}`}>
                {profile.role === "ADMIN" ? "Quản trị viên" : "Thành viên"}
              </span>
            </div>
          </div>
        </div>
        <SignOutButton />
      </header>

      {params.notice === "admin-only" ? (
        <p className={styles.notice} role="status">Khu vực này chỉ dành cho quản trị viên.</p>
      ) : null}
      {params.notice === "signout-failed" ? (
        <p className={styles.notice} role="alert">Không thể đăng xuất. Hãy thử lại.</p>
      ) : null}

      <div className={styles.accountGrid}>
        <section className={styles.section} aria-labelledby="profile-title">
          <h2 id="profile-title">Thông tin cá nhân</h2>
          <ProfileForm
            fullName={profile.full_name}
            phone={profile.phone}
            defaultAddress={profile.default_address}
          />
        </section>

        <section className={styles.section} aria-labelledby="security-title">
          <h2 id="security-title">Bảo mật</h2>
          <PasswordForm />
        </section>
      </div>

      <div className={styles.accountGrid}>
        <section className={styles.section} aria-labelledby="orders-title">
          <h2 id="orders-title">Lịch sử mua hàng</h2>
          {orders.error ? <p className={styles.notice}>{orders.error}</p> : null}
          {orders.data?.length ? (
            <ul className={styles.orderList}>
              {orders.data.map((order) => (
                <li key={order.id} className={styles.orderItem}>
                  <div>
                    <strong>{order.order_code}</strong>
                    <span>{orderStatusLabels[order.status] ?? order.status}</span>
                  </div>
                  <span>{currency.format(order.total_amount)}</span>
                </li>
              ))}
            </ul>
          ) : !orders.error ? (
            <p className={styles.emptyMessage}>Bạn chưa có đơn hàng nào.</p>
          ) : null}
        </section>

        <section className={styles.section} aria-labelledby="favorites-title">
          <h2 id="favorites-title">Nội dung yêu thích</h2>
          {favorites.error ? <p className={styles.notice}>{favorites.error}</p> : null}
          {favorites.data ? <FavoriteList items={favorites.data} /> : null}
        </section>
      </div>
    </main>
  );
}
