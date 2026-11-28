import { Container, Title } from "@mantine/core";
import { LinkButton } from "@/components/layout/link-button";
import styles from "./home-page.module.css";

export function HomeChartbox() {
  return (
    <section className={styles.chartboxSection} aria-labelledby="chartbox-title">
      <Container size="xl">
        <div className={styles.chartbox}>
          <Title order={2} id="chartbox-title" className={styles.sectionTitle}>Chartbox AI</Title>
          <LinkButton href="/chatbot">Mở khung chat</LinkButton>
        </div>
      </Container>
    </section>
  );
}
