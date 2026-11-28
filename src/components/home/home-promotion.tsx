import { Container, Skeleton, Text, Title } from "@mantine/core";
import { RetryDataButton } from "@/components/layout/catalog-navigation";
import type { PublicPromotion } from "@/services/promotion.service";
import { LinkButton } from "@/components/layout/link-button";
import styles from "./home-page.module.css";

export function HomePromotion({ promotions }: { promotions?: PublicPromotion[] | null }) {
  const featured = promotions?.[0];
  return (
    <section className={styles.promotionSection} aria-labelledby="promotion-title">
      <Container size="xl">
        <div className={styles.promotion}>
          <div className={styles.promotionDecor} aria-hidden="true">✳</div>
          <div className={styles.promotionCopy}>
            <Title order={2} id="promotion-title" className={styles.promotionTitle}>
              Ưu đãi
            </Title>
            {promotions === undefined ? <div className={styles.promotionDescription} role="status" aria-label="Đang tải ưu đãi"><Skeleton height="1.5rem" width="70%" /></div> :
              promotions === null ? <div className={styles.promotionDescription} role="alert">Không tải được ưu đãi. <RetryDataButton /></div> :
              <Text className={styles.promotionDescription}>
              {featured ? `${featured.discount_type === "PERCENTAGE" ? `Giảm ${featured.discount_value}%` : `Giảm ${new Intl.NumberFormat("vi-VN").format(featured.discount_value)}đ`} với mã ${featured.code} tại giỏ hàng.` : "Chưa có ưu đãi đang áp dụng."}
              </Text>}
            {promotions?.length ? <div className={styles.promotionCodes}>{promotions.map((promotion) => <div key={promotion.code} className={styles.promotionCode}><strong>{promotion.code}</strong><span>{promotion.name}</span><small>{promotion.application_scope === "ALL" ? "Toàn bộ sản phẩm" : promotion.application_scope === "CATEGORIES" ? "Danh mục được chọn" : "Sản phẩm được chọn"} · Đơn tối thiểu {new Intl.NumberFormat("vi-VN").format(promotion.minimum_order_amount)}đ · Hạn {new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(promotion.ends_at))}</small></div>)}</div> : null}
            <LinkButton href="/products" radius="xl" variant="white" color="blue">
              Xem sản phẩm
            </LinkButton>
          </div>
          <div className={styles.promotionOrbs} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
      </Container>
    </section>
  );
}
