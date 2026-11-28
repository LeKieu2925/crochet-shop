import type { ReactNode } from "react";
import { MobileDrawer } from "./mobile-drawer";
import styles from "@/components/products/products.module.css";

export function CatalogLayout({ filters, filterTitle, summary, children }: {
  filters: ReactNode;
  filterTitle: string;
  summary: ReactNode;
  children: ReactNode;
}) {
  return <div className={styles.catalog}>
    <aside className={styles.filterSidebar} aria-label={filterTitle}>{filters}</aside>
    <section className={styles.results} aria-label="Kết quả tìm kiếm">
      <div className={styles.resultsBar}>
        <p>{summary}</p>
        <MobileDrawer title={filterTitle} label="Bộ lọc" className={styles.filterToggle}>{filters}</MobileDrawer>
      </div>
      {children}
    </section>
  </div>;
}

export function CatalogGrid({ count, children }: { count: number; children: ReactNode }) {
  const columns = Math.min(Math.max(count, 1), 4);
  return <div className={styles.productGrid} data-columns={columns}>{children}</div>;
}
