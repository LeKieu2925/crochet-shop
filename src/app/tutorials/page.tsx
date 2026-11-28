import Link from "next/link";
import { Container } from "@mantine/core";
import { CatalogLayout } from "@/components/layout/catalog-layout";
import { LearningFilters, LearningPager, LessonCard, VideoPlayer } from "@/components/learning/learning-components";
import styles from "@/components/learning/learning.module.css";
import catalogStyles from "@/components/products/products.module.css";
import { getLessonTopics, getStandaloneTutorialVideos, searchLessons } from "@/services/learning.service";

type Search = Promise<Record<string, string | string[] | undefined>>;
function first(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] : value; }

export default async function TutorialsPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const query = first(params.q)?.slice(0, 100) ?? "";
  const level = first(params.level) ?? "";
  const topic = first(params.topic) ?? "";
  const page = Number(first(params.page) ?? 1);
  const videoPage = first(params.videoPage);
  const [result, topics, videos] = await Promise.all([
    searchLessons({ query, level, topic, page }),
    getLessonTopics(),
    getStandaloneTutorialVideos(Number(videoPage ?? 1)),
  ]);
  return <main className={catalogStyles.page}><Container size="xl">
    <header className={styles.tutorialHeader}>
      <h1 className={catalogStyles.heading}>Hướng dẫn móc len</h1>
      {videos.data?.count ? <Link className={styles.secondaryButton} href="#video-huong-dan">Xem video</Link> : null}
    </header>
    <CatalogLayout
      filterTitle="Bộ lọc bài hướng dẫn"
      summary={`${result.data?.count ?? 0} bài hướng dẫn`}
      filters={<LearningFilters action="/tutorials" query={query} level={level} topic={topic} topics={topics.data ?? []} searchLabel="Tìm bài" />}
    >
      {result.error ? <div className={catalogStyles.error} role="alert"><p>{result.error}</p><Link href="/tutorials">Thử lại</Link></div> : result.data?.items.length ? <>
        <div className={styles.lessonList}>
          {result.data.items.map((lesson) => <LessonCard key={lesson.id} lesson={lesson} />)}
        </div>
        <LearningPager path="/tutorials" page={result.data.page} pageSize={result.data.pageSize} count={result.data.count} query={{ q: query, level, topic, videoPage }} />
      </> : <div className={catalogStyles.empty}><h2>Chưa tìm thấy bài hướng dẫn</h2>{query || level || topic ? <Link href="/tutorials">Xóa bộ lọc</Link> : null}</div>}
    </CatalogLayout>
    {videos.error ? <p className={styles.error} role="alert">{videos.error}</p> : videos.data && (videos.data.count > 0 || videos.data.page > 1) ? (
      <section className={styles.contentBlock} aria-labelledby="video-huong-dan">
        <h2 id="video-huong-dan">Video hướng dẫn</h2>
        {videos.data.items.length ? <div className={styles.grid}>{videos.data.items.map((video) => (
          <article key={video.id} className={styles.card}>
            <VideoPlayer url={video.video_url} />
            <div className={`${styles.cardBody} ${styles.videoCardBody}`}>
              <span className={styles.topic}>{video.topic}</span>
              <h3>{video.title}</h3>
              {video.description ? <p>{video.description}</p> : null}
            </div>
          </article>
        ))}</div> : <Link href="/tutorials#video-huong-dan">Về trang video đầu tiên</Link>}
        <LearningPager path="/tutorials" page={videos.data.page} pageSize={videos.data.pageSize} count={videos.data.count} query={{ q: query, level, topic, page: first(params.page) }} pageParam="videoPage" anchor="video-huong-dan" />
      </section>
    ) : null}
  </Container></main>;
}
