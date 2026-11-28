import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import styles from "./site-layout.module.css";

type SiteLayoutProps = {
  children: ReactNode;
};

export function SiteLayout({ children }: SiteLayoutProps) {
  return (
    <div className={styles.site}>
      {/* Liên kết giúp người dùng bàn phím bỏ qua menu và tới thẳng nội dung. */}
      <a className={styles.skipLink} href="#main-content">
        Bỏ qua điều hướng
      </a>
      <div className={`${styles.storeChrome} ${styles.stickyHeader}`}><SiteHeader /></div>
      <div className={styles.content} id="main-content" tabIndex={-1}>
        {children}
      </div>
      <div className={styles.storeChrome}><SiteFooter /></div>
    </div>
  );
}
