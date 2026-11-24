import { Anchor, Badge, Card, Container, SimpleGrid, Text, Title } from "@mantine/core";
import { SectionHeading } from "@/components/home/section-heading";
import type { Lesson } from "@/services/learning.service";
import styles from "./home-page.module.css";

const levels: Record<string, string> = { BEGINNER: "Cơ bản", INTERMEDIATE: "Trung cấp", ADVANCED: "Nâng cao" };

export function HomeTutorials({ lessons }: { lessons: Lesson[] }) {
  return <section className={styles.section}><Container size="xl">
    <SectionHeading eyebrow="Học từng mũi móc" title="Bắt đầu từ những điều cơ bản" description="Các bài hướng dẫn giúp bạn thực hành theo cấp độ, với hình ảnh và video khi có sẵn." action={{ label: "Xem tất cả bài học", href: "/tutorials" }} />
    {lessons.length ? <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" className={styles.tutorialGrid}>
      {lessons.map((lesson, index) => <Card key={lesson.id} className={styles.tutorialCard} radius="lg" padding={0} withBorder>
        <div className={styles.tutorialArtwork} data-tone={index % 2 ? "lavender" : "peach"} aria-hidden="true"><span className={styles.lessonNumber}>0{index + 1}</span><span className={styles.lessonLoop} /><span className={styles.lessonLoopSmall} /><span className={styles.lessonThread} /></div>
        <div className={styles.tutorialBody}><Badge variant="light" color="blue" radius="xl">{levels[lesson.level]}</Badge><Title order={3} className={styles.tutorialTitle}>{lesson.title}</Title><Text className={styles.tutorialDuration}>{lesson.topic || "Bài hướng dẫn"}</Text><Anchor component="a" href={`/tutorials/${encodeURIComponent(lesson.slug)}`} className={styles.cardAction}>Khám phá bài học <span aria-hidden="true">→</span></Anchor></div>
      </Card>)}
    </SimpleGrid> : <Text c="dimmed">Các bài học mới sẽ được cập nhật tại đây.</Text>}
  </Container></section>;
}
