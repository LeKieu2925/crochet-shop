import Link from "next/link";
import { LearningFilters, LearningPager, LessonCard } from "@/components/learning/learning-components";
import styles from "@/components/learning/learning.module.css";
import { getLessonTopics, searchLessons } from "@/services/learning.service";

type Search = Promise<Record<string, string | string[] | undefined>>;
function first(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] : value; }

export default async function TutorialsPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const query = first(params.q)?.slice(0, 100) ?? "";
  const level = first(params.level) ?? "";
  const topic = first(params.topic) ?? "";
  const page = Number(first(params.page) ?? 1);
  const [result, topics] = await Promise.all([searchLessons({ query, level, topic, page }), getLessonTopics()]);
  return <main className={styles.page}><div className={styles.container}>
    <header className={styles.pageHeader}><p className={styles.eyebrow}>HỌC MÓC LEN</p><h1>Bài hướng dẫn</h1><p>Học theo từng bước, chọn cấp độ phù hợp và mở bài để xem hình ảnh, video cùng hướng dẫn chi tiết.</p></header>
    <LearningFilters action="/tutorials" query={query} level={level} topic={topic} topics={topics.data ?? []} topicLabel="Chủ đề" />
    {result.error ? <p className={styles.error} role="alert">{result.error}</p> : result.data?.items.length ? <>
      <p className={styles.resultCount}>{result.data.count} bài hướng dẫn</p><div className={styles.grid}>{result.data.items.map((lesson) => <LessonCard key={lesson.id} lesson={lesson} />)}</div>
      <LearningPager path="/tutorials" page={result.data.page} pageSize={result.data.pageSize} count={result.data.count} query={{ q: query, level, topic }} />
    </> : <section className={styles.empty}><h2>Chưa có bài hướng dẫn phù hợp</h2><p>Thử bỏ bớt bộ lọc hoặc quay lại danh sách bài học.</p><Link href="/tutorials">Xóa bộ lọc</Link></section>}
  </div></main>;
}
