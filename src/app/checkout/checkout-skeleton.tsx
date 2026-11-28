import { Skeleton, Stack } from "@mantine/core";
import styles from "@/app/cart/shop-flow.module.css";

export function CheckoutSkeleton() {
  return <main className={styles.page} role="status" aria-label="Đang tải thanh toán">
    <h1>Thông tin nhận hàng</h1>
    <div className={styles.checkoutGrid} aria-hidden="true">
      <div className={styles.form}>
        <Skeleton height="6rem" />
        {[44, 44, 80, 80].map((height, index) => <Stack key={index} gap="xs">
          <Skeleton height="1.25rem" width="38%" /><Skeleton height={height} />
        </Stack>)}
        <Skeleton height="3.5rem" /><Skeleton height="2.7rem" />
      </div>
      <section className={styles.summary}>
        <Skeleton height="1.75rem" width="8rem" /><Skeleton height="1.5rem" width="75%" />
        <Skeleton height="1.5rem" width="65%" />
      </section>
    </div>
  </main>;
}
