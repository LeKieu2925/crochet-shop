import { Skeleton, Stack } from "@mantine/core";
import styles from "@/components/learning/learning.module.css";
import contentStyles from "./tutorial-content.module.css";

export default function TutorialDetailLoading() {
  return <main className={styles.page} role="status" aria-label="Đang tải bài hướng dẫn">
    <div className={`${styles.container} ${styles.detail}`} aria-hidden="true">
      <div className={styles.backLink}><Skeleton height="1.5rem" width="11rem" /></div>
      <div className={contentStyles.overview} data-has-image="true">
        <Stack component="header" className={styles.detailHeader} gap="xs">
          <Skeleton height="1.25rem" width="42%" /><Skeleton height="2.5rem" width="75%" />
          <Skeleton height="1.5rem" width="85%" />
        </Stack>
        <div className={contentStyles.cover}><Skeleton height="100%" /></div>
      </div>
    </div>
  </main>;
}
