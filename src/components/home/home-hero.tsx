import { Badge, Button, Container, Group, Text, Title } from "@mantine/core";
import styles from "./home-page.module.css";

export function HomeHero() {
  return (
    <section className={styles.heroSection}>
      <Container size="xl" className={styles.heroContainer}>
        <div className={styles.hero}>
          <div className={styles.heroCopy}>
            <Badge className={styles.heroBadge} variant="light" radius="xl">
              Len sợi · Thủ công · Học móc len
            </Badge>
            <Title order={1} className={styles.heroTitle}>
              Từng sợi len, <span>một niềm vui</span> được đan nên.
            </Title>
            <Text className={styles.heroDescription}>
              Tìm cảm hứng cho món đồ handmade tiếp theo, khám phá len sợi và học móc từ những
              bước đầu tiên.
            </Text>
            <Group className={styles.heroActions}>
              <Button component="a" href="/products" size="md" radius="xl">
                Khám phá sản phẩm
              </Button>
              <Button component="a" href="/tutorials" size="md" radius="xl" variant="default">
                Bắt đầu học móc
              </Button>
            </Group>
            <Text className={styles.heroNote}>Một góc nhỏ dành cho những đôi tay thích sáng tạo.</Text>
          </div>

          <div className={styles.heroArtwork} aria-hidden="true">
            <div className={styles.artworkHalo} />
            <div className={styles.yarnBall}>
              <svg viewBox="0 0 300 260" role="presentation">
                <defs>
                  <radialGradient id="yarn-shade" cx="35%" cy="28%" r="75%">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="0.48" stopColor="#d9eaff" />
                    <stop offset="1" stopColor="#8db9e8" />
                  </radialGradient>
                </defs>
                <ellipse cx="150" cy="132" rx="105" ry="96" fill="url(#yarn-shade)" />
                <g fill="none" stroke="#6d9ed2" strokeLinecap="round" strokeWidth="5" opacity="0.78">
                  <path d="M70 102c30-50 111-66 158-31 37 27 34 87-5 120-39 33-102 34-139 5-38-30-31-81 13-108 45-27 106-17 127 15 21 31-2 73-41 82-39 8-77-16-77-47 0-30 36-50 68-42 25 7 34 31 20 49" />
                  <path d="M53 137c11 53 60 89 113 83 53-6 91-44 83-89M93 45c47-19 104-9 138 27" />
                </g>
                <path d="M120 202c-24 23-41 36-62 39-16 2-22-11-11-22 14-14 37-13 54-3" fill="none" stroke="#e9a98e" strokeLinecap="round" strokeWidth="6" />
              </svg>
            </div>
            <div className={`${styles.floatNote} ${styles.floatNoteTop}`}>
              <span className={styles.floatDot} />
              Sợi mềm, ý tưởng xinh
            </div>
            <div className={`${styles.floatNote} ${styles.floatNoteBottom}`}>
              <span className={styles.stitchMark}>✳</span>
              Móc theo cách của bạn
            </div>
            <span className={`${styles.sparkle} ${styles.sparkleOne}`}>✦</span>
            <span className={`${styles.sparkle} ${styles.sparkleTwo}`}>✧</span>
          </div>
        </div>
      </Container>
    </section>
  );
}
