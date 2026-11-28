import { Skeleton, Stack } from "@mantine/core";
import styles from "./account.module.css";

export function AccountSkeleton() {
  return <main className={styles.page} role="status" aria-label="Đang tải tài khoản">
    <div className={styles.accountHeader} aria-hidden="true">
      <div className={styles.profileSummary}>
        <span className={styles.profileInitial}><Skeleton height="100%" circle /></span>
        <Stack gap="xs"><Skeleton height="2rem" width="10rem" /><Skeleton height="1.25rem" width="8rem" /></Stack>
      </div>
      <Skeleton height="2.25rem" width="6rem" />
    </div>
    {[3, 2].map((fields, group) => <div className={styles.accountGrid} aria-hidden="true" key={group}>
      {[0, 1].map((column) => <section className={styles.section} key={column}>
        <Stack gap="md">
          <Skeleton height="1.5rem" width="45%" />
          {Array.from({ length: fields }, (_, index) => <Skeleton key={index} height="2.75rem" />)}
        </Stack>
      </section>)}
    </div>)}
  </main>;
}
