import Link from "next/link";
import { Container } from "@mantine/core";
import { CatalogLayout } from "@/components/layout/catalog-layout";
import { LearningFilters, LearningPager, LessonCard, VideoPlayer } from "@/components/learning/learning-components";
import styles from "@/components/learning/learning.module.css";
import catalogStyles from "@/components/products/products.module.css";
import { getLessonTopics, getStandaloneTutorialVideos, searchLessons } from "@/services/learning.service";

type Search = Promise<Record<string, string | string[] | undefined>>;
function first(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] : value; }

export default function TutorialsPage({ searchParams }: { searchParams: Search }) {
  return <Suspense fallback={<main className={catalogStyles.page}><Container size="xl">
    <h1 className={catalogStyles.heading}>Hướng dẫn móc len</h1>
    <CatalogSkeleton kind="lessons" filterTitle="Bộ lọc bài hướng dẫn" />
  </Container></main>}>
    <TutorialsResults searchParams={searchParams} />
  </Suspense>;
}

async function TutorialsResults({ searchParams }: { searchParams: Search }) {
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
      summary={result.data ? `${result.data.count} bài hướng dẫn` : null}
      filters={<LearningFilters action="/tutorials" query={query} level={level} topic={topic} topics={topics.data ?? []} searchLabel="Tìm bài" />}
    >
      {topics.error ? <div className={catalogStyles.error} role="alert"><p>{topics.error}</p><RetryDataButton /></div> : null}
      {result.error ? <div className={catalogStyles.error} role="alert"><p>{result.error}</p><RetryDataButton /></div> : result.data?.items.length ? <>
        <div className={styles.lessonList}>
          {result.data.items.map((lesson) => <LessonCard key={lesson.id} lesson={lesson} />)}
        </div>
        <LearningPager path="/tutorials" page={result.data.page} pageSize={result.data.pageSize} count={result.data.count} query={{ q: query, level, topic, videoPage }} />
      </> : <div className={catalogStyles.empty}><h2>Chưa tìm thấy bài hướng dẫn</h2>{query || level || topic ? <CatalogUpdateLink href="/tutorials">Xóa bộ lọc</CatalogUpdateLink> : null}</div>}
    </CatalogLayout>
    {videos.error ? <div className={catalogStyles.error} role="alert"><p>{videos.error}</p><RetryDataButton /></div> : videos.data && (videos.data.count > 0 || videos.data.page > 1) ? (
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
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/layout/catalog-skeleton";
import { CatalogUpdateLink, RetryDataButton } from "@/components/layout/catalog-navigation";
