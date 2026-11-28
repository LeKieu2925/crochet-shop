import { Skeleton } from "@mantine/core";
import styles from "./chart-detail.module.css";

export default function ChartDetailLoading() {
  return <main className={styles.page} role="status" aria-label="Đang tải chi tiết Chart">
    <div aria-hidden="true">
      <div className={styles.backLink}><Skeleton height="1rem" width="7rem" /></div>
      <div className={styles.hero}>
        <div className={styles.intro}>
          <Skeleton height="1.5rem" width="38%" />
          <Skeleton height="2.5rem" width="88%" />
          <Skeleton height="1.25rem" width="74%" />
          <Skeleton height="2.75rem" width="70%" />
        </div>
        <div className={styles.preview}><Skeleton height="100%" /></div>
      </div>
    </div>
  </main>;
}
