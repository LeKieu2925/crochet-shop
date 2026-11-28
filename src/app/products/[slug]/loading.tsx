import { Container, Skeleton } from "@mantine/core";
import styles from "@/components/products/products.module.css";

export default function ProductDetailLoading() {
  return <main className={styles.page} role="status" aria-label="Đang tải chi tiết sản phẩm">
    <Container size="xl">
      <div className={styles.backLink}><Skeleton height="1.5rem" width="10rem" /></div>
      <div className={styles.detail} aria-hidden="true">
        <div className={styles.detailGallery}><div className={styles.detailImage}><Skeleton height="100%" radius={0} /></div></div>
        <div className={styles.detailInfo}>
          <Skeleton height="2.5rem" width="80%" /><Skeleton height="1.5rem" width="35%" />
          <Skeleton height="1.35rem" width="42%" /><Skeleton height="2.7rem" width="70%" />
          <Skeleton height="2.7rem" width="60%" />
        </div>
      </div>
    </Container>
  </main>;
}
