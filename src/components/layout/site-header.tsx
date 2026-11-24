import Link from "next/link";
import { siteNavigation } from "@/constants/site-navigation";
import styles from "./site-header.module.css";

export function SiteHeader() {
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

          <div className={styles.actions}>
            <Link className={styles.actionLink} href="/account" aria-label="Tài khoản">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20c.5-3.5 3.2-5.5 7-5.5s6.5 2 7 5.5" />
              </svg>
              <span>Tài khoản</span>
            </Link>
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
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
