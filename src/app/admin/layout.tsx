import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/permissions";
import { MobileDrawer } from "@/components/layout/mobile-drawer";
import styles from "./admin.module.css";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const navigation = <nav className={styles.adminNavigation} aria-label="Điều hướng quản trị">
        <Link href="/admin">Tổng quan</Link>
        <Link href="/admin/products">Quản lý sản phẩm</Link>
        <Link href="/admin/products/new">Thêm sản phẩm</Link>
        <Link href="/admin/categories">Danh mục</Link>
        <Link href="/admin/orders">Đơn hàng</Link>
        <Link href="/admin/users">Người dùng</Link>
        <Link href="/admin/lessons">Bài hướng dẫn</Link>
        <Link href="/admin/charts">Thư viện Chart</Link>
        <Link href="/admin/videos">Video</Link>
        <Link href="/admin/promotions">Khuyến mãi</Link>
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
