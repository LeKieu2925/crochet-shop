import { Button, Container, Text, Title } from "@mantine/core";
import styles from "./home-page.module.css";

export function HomePromotion() {
  return (
    <section className={styles.promotionSection} aria-labelledby="promotion-title">
      <Container size="xl">
        <div className={styles.promotion}>
          <div className={styles.promotionDecor} aria-hidden="true">✳</div>
          <div className={styles.promotionCopy}>
            <Text className={styles.promotionEyebrow}>Góc ưu đãi thủ công</Text>
            <Title order={2} id="promotion-title" className={styles.promotionTitle}>
              Những điều dễ thương đang được chuẩn bị.
            </Title>
            <Text className={styles.promotionDescription}>
              Các chương trình dành cho bạn sẽ được cập nhật tại đây. Trong lúc chờ đợi, hãy tìm cảm hứng cho món đồ móc tiếp theo.
            </Text>
            <Button component="a" href="/products" radius="xl" variant="white" color="blue">
              Ghé xem cửa hàng
            </Button>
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
