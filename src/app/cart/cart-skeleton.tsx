import { Skeleton, Stack } from "@mantine/core";
import styles from "./shop-flow.module.css";

export function CartSkeleton() {
  return <main className={styles.page} role="status" aria-label="Đang tải giỏ hàng">
    <h1>Giỏ hàng</h1>
    <div className={styles.lines} aria-hidden="true">
      <section className={styles.line}>
        <Stack gap="xs"><Skeleton height="1.4rem" width="65%" /><Skeleton height="1rem" width="48%" /></Stack>
        <span className={styles.inlineForm}><Skeleton height="2.5rem" width="7rem" /></span>
        <strong><Skeleton height="1.4rem" width="4rem" /></strong>
        <span className={styles.cartLoadingRemove}><Skeleton height="1.4rem" width="2rem" /></span>
      </section>
    </div>
    <section className={styles.summary} aria-hidden="true">
      <Stack gap="sm"><Skeleton height="1.5rem" width="9rem" /><Skeleton height="1.3rem" width="65%" /><Skeleton height="2.7rem" width="12rem" /></Stack>
    </section>
  </main>;
}
