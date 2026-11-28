import Link from "next/link";
import { Badge, Card, Container, SimpleGrid, Text, Title } from "@mantine/core";
import { SectionHeading } from "@/components/home/section-heading";
import { StoreImage } from "@/components/layout/store-image";
import { isSafeMediaUrl, type LessonHighlight } from "@/services/learning.service";
import styles from "./home-page.module.css";

const levels: Record<string, string> = { BEGINNER: "Cơ bản", INTERMEDIATE: "Trung cấp", ADVANCED: "Nâng cao" };

export function HomeTutorials({ lessons }: { lessons: LessonHighlight[] }) {
  return <section className={styles.section}><Container size="xl">
    <SectionHeading title="Hướng dẫn móc len" action={{ label: "Xem tất cả", href: "/tutorials" }} />
    {lessons.length ? <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
      {lessons.map((lesson) => <Card key={lesson.id} className={styles.tutorialCard} padding={0} withBorder>
        <div className={styles.tutorialArtwork}><StoreImage src={isSafeMediaUrl(lesson.thumbnail_url) ? lesson.thumbnail_url : null} alt={lesson.title} fill sizes="(max-width: 768px) 100vw, 33vw" /></div>
        <div className={styles.tutorialBody}><Badge variant="light" color="blue" radius="xl">{levels[lesson.level]}</Badge><Title order={3} className={styles.tutorialTitle}>{lesson.title}</Title><Text className={styles.tutorialDuration}>{lesson.topic || "Bài hướng dẫn"}</Text><Link href={`/tutorials/${encodeURIComponent(lesson.slug)}`} className={styles.cardAction}>Khám phá bài học <span aria-hidden="true">→</span></Link></div>
      </Card>)}
    </SimpleGrid> : <Text c="dimmed">Các bài học mới sẽ được cập nhật tại đây.</Text>}
  </Container></section>;
}
