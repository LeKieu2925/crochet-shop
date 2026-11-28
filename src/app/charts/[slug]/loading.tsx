import { Skeleton, Stack } from "@mantine/core";
import styles from "@/components/learning/learning.module.css";

export default function ChartDetailLoading() {
  return <main className={styles.page} role="status" aria-label="Đang tải chi tiết Chart">
    <div className={`${styles.container} ${styles.detail}`} aria-hidden="true">
      <div className={styles.backLink}><Skeleton height="1.5rem" width="9rem" /></div>
      <Stack className={styles.detailHeader} gap="xs">
        <Skeleton height="1.25rem" width="30%" /><Skeleton height="2.5rem" width="75%" />
        <Skeleton height="1.5rem" width="85%" />
      </Stack>
      <div className={`${styles.heroImage} ${styles.chartHero}`}><Skeleton height="100%" /></div>
    </div>
  </main>;
}
