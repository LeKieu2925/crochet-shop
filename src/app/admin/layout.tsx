import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/permissions";
import { MobileDrawer } from "@/components/layout/mobile-drawer";
import { NavigationPending } from "@/components/layout/navigation-pending";
import { PendingOrderIndicator } from "@/components/admin/pending-order-indicator";
import { getPendingOrderCount } from "@/services/admin.service";
import styles from "./admin.module.css";

async function PendingOrderNavCount() {
  const count = await getPendingOrderCount().catch(() => null);
  return <PendingOrderIndicator count={count} />;
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const navigation = <nav className={styles.adminNavigation} aria-label="Điều hướng quản trị">
        <Link href="/admin">Tổng quan<NavigationPending /></Link>
        <Link href="/admin/products">Quản lý sản phẩm<NavigationPending /></Link>
        <Link href="/admin/products/new">Thêm sản phẩm<NavigationPending /></Link>
        <Link href="/admin/categories">Danh mục<NavigationPending /></Link>
        <Link href="/admin/orders">Đơn hàng <Suspense fallback={null}><PendingOrderNavCount /></Suspense><NavigationPending /></Link>
        <Link href="/admin/users">Người dùng<NavigationPending /></Link>
        <Link href="/admin/lessons">Bài hướng dẫn<NavigationPending /></Link>
        <Link href="/admin/charts">Thư viện Chart<NavigationPending /></Link>
        <Link href="/admin/videos">Video<NavigationPending /></Link>
        <Link href="/admin/promotions">Khuyến mãi<NavigationPending /></Link>
      <Link className={styles.storeLink} href="/">← Về cửa hàng</Link>
    </nav>;
  return <div className={styles.shell} data-admin-shell>
    <a href="#admin-content" className={styles.skipLink}>Bỏ qua điều hướng quản trị</a>
    <aside className={styles.sidebar}>
      <Link className={styles.brand} href="/admin">Crochet Shop <span>Quản trị</span></Link>
      <div className={styles.desktopNavigation}>{navigation}</div>
      <MobileDrawer className={styles.mobileNavigation} title="Điều hướng quản trị" label="Menu quản trị">{navigation}</MobileDrawer>
    </aside>
    <div className={styles.content} id="admin-content" tabIndex={-1}>{children}</div>
  </div>;
}
