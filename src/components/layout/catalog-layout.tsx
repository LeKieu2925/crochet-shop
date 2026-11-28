import type { ReactNode } from "react";
import { MobileDrawer } from "./mobile-drawer";
import { CatalogNavigationProvider, CatalogUpdateStatus } from "./catalog-navigation";
import { Skeleton } from "@mantine/core";
import styles from "@/components/products/products.module.css";

export function CatalogLayout({ filters, filterTitle, summary, children, loading }: {
  filters: ReactNode;
  filterTitle: string;
  summary: ReactNode;
  children: ReactNode;
  loading?: boolean;
}) {
  return <CatalogNavigationProvider><div className={styles.catalog}>
    <aside className={styles.filterSidebar} aria-label={filterTitle}>{filters}</aside>
    <section className={styles.results} aria-label="Kết quả tìm kiếm">
      <div className={styles.resultsBar}>
        <div className={styles.resultSummary}>{summary} <CatalogUpdateStatus /></div>
        {loading ? <div className={styles.filterToggle} aria-hidden="true"><Skeleton height={44} width="6rem" /></div> :
          <MobileDrawer title={filterTitle} label="Bộ lọc" className={styles.filterToggle}>{filters}</MobileDrawer>}
      </div>
      {children}
    </section>
  </div></CatalogNavigationProvider>;
}

export function CatalogGrid({ count, children }: { count: number; children: ReactNode }) {
  const columns = Math.min(Math.max(count, 1), 4);
  return <div className={styles.productGrid} data-columns={columns}>{children}</div>;
}
