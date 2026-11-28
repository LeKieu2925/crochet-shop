import Image from "next/image";
import { Container, Group } from "@mantine/core";
import { LinkButton } from "@/components/layout/link-button";
import styles from "./home-page.module.css";

export function HomeHero() {
  return (
    <section className={styles.heroSection}>
      <Container size="xl">
        <div className={styles.hero}>
          <div className={styles.heroCopy}>
            <h1 className={styles.heroTitle}>Len sợi cho dự án móc tiếp theo</h1>
            <p className={styles.heroDescription}>
              Chọn len, kim móc và phụ kiện cho món đồ bạn muốn làm. Khám phá bài hướng dẫn nếu bạn đang học những mũi móc đầu tiên.
            </p>
            <Group className={styles.heroActions}>
              <LinkButton href="/products" size="md">Xem sản phẩm</LinkButton>
              <LinkButton href="/tutorials" size="md" variant="outline">Học móc len</LinkButton>
            </Group>
          </div>
          <div className={styles.heroArtwork}>
            <Image src="/images/yarn-studio.jpg" alt="Những cuộn len tông nâu ấm và kim đan" fill preload sizes="(min-width: 1400px) 750px, (min-width: 768px) 55vw, 100vw" />
          </div>
        </div>
      </Container>
    </section>
  );
}
