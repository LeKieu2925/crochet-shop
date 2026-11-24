import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/permissions";
import styles from "./admin.module.css";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <div className={styles.shell}>
    <aside className={styles.sidebar}>
      <Link className={styles.brand} href="/admin">Crochet Shop <span>Quản trị</span></Link>
      <nav aria-label="Điều hướng quản trị">
        <Link href="/admin">Tổng quan</Link><Link href="/admin/products">Sản phẩm</Link><Link href="/admin/categories">Danh mục</Link><Link href="/admin/orders">Đơn hàng</Link><Link href="/admin/users">Người dùng</Link><Link href="/admin/lessons">Bài hướng dẫn</Link><Link href="/admin/charts">Thư viện Chart</Link><Link href="/admin/videos">Video</Link><Link href="/admin/promotions">Khuyến mãi</Link>
      </nav>
      <Link className={styles.storeLink} href="/">← Về cửa hàng</Link>
    </aside>
    <div className={styles.content}>{children}</div>
  </div>;
}
