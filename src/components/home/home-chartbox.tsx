import { Badge, Button, Container, Group, Text, Title } from "@mantine/core";
import styles from "./home-page.module.css";

export function HomeChartbox() {
  return (
    <section className={styles.chartboxSection} aria-labelledby="chartbox-title">
      <Container size="xl">
        <div className={styles.chartbox}>
          <div className={styles.chartboxCopy}>
            <Badge className={styles.chartboxBadge} variant="white" radius="xl">Chartbox AI</Badge>
            <Title order={2} id="chartbox-title" className={styles.chartboxTitle}>
              Cùng bạn gỡ rối những ký hiệu móc len.
            </Title>
            <Text className={styles.chartboxDescription}>
              Chartbox AI được định hướng trở thành người bạn đồng hành khi bạn đọc chart và học kỹ thuật móc.
            </Text>
            <Button component="a" href="/chatbot" radius="xl" color="dark" size="md">
              Tìm hiểu Chartbox AI
            </Button>
            <Text className={styles.chartboxNote}>Hỏi về chart, nguyên liệu và kỹ thuật móc len</Text>
          </div>
          <div className={styles.chatPreview} aria-hidden="true">
            <div className={styles.chatTop}><span /><span /><span /></div>
            <div className={`${styles.chatBubble} ${styles.chatBubbleUser}`}>Ký hiệu vòng tròn trong chart nghĩa là gì?</div>
            <div className={styles.chatBubble}>Chartbox AI sẽ giúp bạn tìm hiểu từng ký hiệu.</div>
            <Group className={styles.chatInput}><span>Hỏi về chart móc len...</span><b>↑</b></Group>
          </div>
        </div>
      </Container>
    </section>
  );
}
