import Image from "next/image";
import { Anchor, Badge, Card, Container, SimpleGrid, Text, Title } from "@mantine/core";
import { SectionHeading } from "@/components/home/section-heading";
import type { CrochetChart } from "@/services/learning.service";
import { isSafeMediaUrl } from "@/services/learning.service";
import styles from "./home-page.module.css";

export function HomeCharts({ charts }: { charts: CrochetChart[] }) {
  return <section className={`${styles.section} ${styles.sectionTint}`}><Container size="xl">
    <SectionHeading eyebrow="Ý tưởng từ từng mũi móc" title="Chart nhỏ, cảm hứng lớn" description="Khám phá sơ đồ móc len cho dự án tiếp theo của bạn." action={{ label: "Mở thư viện Chart", href: "/charts" }} />
    {charts.length ? <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg" className={styles.chartGrid}>
      {charts.map((chart) => <Card key={chart.id} className={styles.chartCard} radius="lg" padding={0} withBorder>
        <div className={styles.chartArtwork} data-tone="peach">
          <Badge className={styles.chartLabel} variant="white" radius="xl">{chart.theme}</Badge>
          {isSafeMediaUrl(chart.image_url) ? <Image src={chart.image_url} alt={`Sơ đồ ${chart.title}`} fill sizes="(max-width: 700px) 100vw, 50vw" unoptimized style={{ objectFit: "contain", padding: "1rem" }} /> : <Text c="dimmed">Chart móc len</Text>}
        </div>
        <div className={styles.chartBody}><Text className={styles.productDetail}>{chart.level === "BEGINNER" ? "Cơ bản" : chart.level === "INTERMEDIATE" ? "Trung cấp" : "Nâng cao"}</Text><Title order={3} className={styles.chartTitle}>{chart.title}</Title><Anchor component="a" href={`/charts/${encodeURIComponent(chart.slug)}`} className={styles.cardAction}>Xem Chart <span aria-hidden="true">→</span></Anchor></div>
      </Card>)}
    </SimpleGrid> : <Text c="dimmed">Thư viện Chart sẽ xuất hiện tại đây khi có nội dung được đăng.</Text>}
  </Container></section>;
}
