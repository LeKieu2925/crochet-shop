import Link from "next/link";
import { StoreImage } from "@/components/layout/store-image";
import { Badge, Card, Container, SimpleGrid, Skeleton, Text, Title } from "@mantine/core";
import { RetryDataButton } from "@/components/layout/catalog-navigation";
import { SectionHeading } from "@/components/home/section-heading";
import type { ChartHighlight } from "@/services/learning.service";
import { isSafeMediaUrl } from "@/services/learning.service";
import styles from "./home-page.module.css";

export function HomeCharts({ charts }: { charts?: ChartHighlight[] | null }) {
  return <section className={`${styles.section} ${styles.sectionTint}`}><Container size="xl">
    <SectionHeading title="Thư viện Chart" action={{ label: "Xem tất cả", href: "/charts" }} />
    {charts === null ? <div role="alert"><Text c="red">Không tải được Chart.</Text><RetryDataButton /></div> :
    charts === undefined ? <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg" role="status" aria-label="Đang tải Chart">
      {Array.from({ length: 2 }, (_, index) => <Card key={index} className={styles.chartCard} padding={0} withBorder aria-hidden="true">
        <div className={styles.chartArtwork}><Skeleton height="100%" radius={0} /><Skeleton className={styles.chartLabel} height="1.5rem" width="4rem" /></div>
        <div className={styles.chartBody}><Skeleton height="1.5rem" width="35%" /><Skeleton height="1.5rem" width="75%" /><Skeleton height="1.25rem" width="45%" /></div>
      </Card>)}
    </SimpleGrid> : charts.length ? <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
      {charts.map((chart) => <Card key={chart.id} className={styles.chartCard} radius="lg" padding={0} withBorder>
        <div className={styles.chartArtwork} data-tone="peach">
          <Badge className={styles.chartLabel} variant="white" radius="xl">{chart.theme}</Badge>
          <StoreImage src={isSafeMediaUrl(chart.image_url) ? chart.image_url : null} alt={`Sơ đồ ${chart.title}`} fill sizes="(max-width: 700px) 100vw, 50vw" style={{ objectFit: "contain", padding: "1rem" }} />
        </div>
        <div className={styles.chartBody}><Text className={styles.productDetail}>{chart.level === "BEGINNER" ? "Cơ bản" : chart.level === "INTERMEDIATE" ? "Trung cấp" : "Nâng cao"}</Text><Title order={3} className={styles.chartTitle}>{chart.title}</Title><Link href={`/charts/${encodeURIComponent(chart.slug)}`} className={styles.cardAction}>Xem Chart <span aria-hidden="true">→</span></Link></div>
      </Card>)}
    </SimpleGrid> : <Text c="dimmed">Thư viện Chart sẽ xuất hiện tại đây khi có nội dung được đăng.</Text>}
  </Container></section>;
}
