import Form from "next/form";
import Link from "next/link";
import { siteNavigation } from "@/constants/site-navigation";
import { isCurrentUserAdmin } from "@/lib/auth/permissions";
import styles from "./site-header.module.css";
import { MobileDrawer } from "./mobile-drawer";
import { NavigationLink } from "./navigation-link";

export async function SiteHeader() {
  const showAdminLink = await isCurrentUserAdmin();

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.topRow}>
          <Link className={styles.brand} href="/" aria-label="Crochet Shop - Trang chủ">
            <svg className={styles.brandMark} viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="18" fill="currentColor" />
              <path
                d="M11 16c4-6 14-7 18-1M10 21c5-6 15-5 20 1M12 26c4-4 11-4 16 0"
                fill="none"
                stroke="white"
                strokeLinecap="round"
                strokeWidth="2"
              />
            </svg>
            <span className={styles.brandText}>
              <strong>Crochet Shop</strong>
              <small>Len & cảm hứng thủ công</small>
            </span>
          </Link>

          <Form action="/products" className={styles.search} role="search">
            <input name="q" type="search" aria-label="Tìm sản phẩm" placeholder="Tìm len, kim móc, phụ kiện…" maxLength={100}/>
            <button type="submit" aria-label="Tìm kiếm">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 5 5" /></svg>
            </button>
          </Form>

          <div className={styles.actions}>
            {showAdminLink ? <Link className={`${styles.actionLink} ${styles.adminLink}`} href="/admin" aria-label="Vào trang quản trị Admin">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3 20 6v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>Admin</span>
            </Link> : null}
            <Link className={styles.actionLink} href="/account" aria-label="Tài khoản">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20c.5-3.5 3.2-5.5 7-5.5s6.5 2 7 5.5" />
              </svg>
              <span>Tài khoản</span>
            </Link>
            <MobileDrawer title="Điều hướng chính" className={styles.mobileMenu} label={<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>}>
              <nav className={styles.drawerNav} aria-label="Điều hướng chính">
                {siteNavigation.map((item) => <NavigationLink key={item.href} href={item.href}>{item.label}</NavigationLink>)}
              </nav>
            </MobileDrawer>
            <Link className={`${styles.actionLink} ${styles.cartLink}`} href="/cart" aria-label="Giỏ hàng">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L21 8H6" />
                <circle cx="10" cy="20" r="1" />
                <circle cx="18" cy="20" r="1" />
              </svg>
              <span>Giỏ hàng</span>
            </Link>
          </div>
        </div>

        <nav className={styles.navigation} aria-label="Điều hướng chính">
          <ul>
            {siteNavigation.map((item) => (
              <li key={item.href}>
                <NavigationLink href={item.href}>{item.label}</NavigationLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
