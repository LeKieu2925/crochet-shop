import { StoreImage } from "@/components/layout/store-image";
import { RetryDataButton } from "@/components/layout/catalog-navigation";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonViewer, VideoPlayer } from "@/components/learning/learning-components";
import { LessonCommentForm } from "@/components/learning/learning-actions";
import { readTutorialNotes } from "@/lib/tutorial-notes";
import styles from "@/components/learning/learning.module.css";
import contentStyles from "./tutorial-content.module.css";
import { getLearningViewer, getLessonBySlug, getLessonComments, isSafeMediaUrl } from "@/services/learning.service";

type TutorialStep = { title?: string; content?: string; imageUrl?: string | null };
function readSteps(value: unknown): TutorialStep[] {
  if (!Array.isArray(value)) return [];
  return value.map((step) => typeof step === "object" && step !== null && !Array.isArray(step)
    ? step as TutorialStep : { content: String(step) });
}

export default async function TutorialDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getLessonBySlug(slug);
  if (result.error) return <main className={styles.page}><div className={styles.container}><div className={styles.error} role="alert"><p>{result.error}</p><RetryDataButton /></div><Link href="/tutorials">Quay lại bài hướng dẫn</Link></div></main>;
  if (!result.data) notFound();
  const lesson = result.data;
  const { materialsText, chartText, legacyMaterials } = readTutorialNotes(lesson.materials);
  const [comments, viewer] = await Promise.all([getLessonComments(lesson.id), getLearningViewer()]);
  const steps = readSteps(lesson.steps);
  const level = lesson.level === "BEGINNER" ? "Cơ bản" : lesson.level === "INTERMEDIATE" ? "Trung cấp" : "Nâng cao";

  return <main className={styles.page}><article className={`${styles.container} ${styles.detail}`}>
    <Link href="/tutorials" className={styles.backLink}>← Tất cả bài hướng dẫn</Link>
    <div className={contentStyles.overview} data-has-image={isSafeMediaUrl(lesson.thumbnail_url) ? "true" : undefined}>
      <header className={styles.detailHeader}><p className={styles.eyebrow}>{lesson.topic || "Bài học móc len"} · {level} · {lesson.view_count.toLocaleString("vi-VN")} lượt xem</p><h1>{lesson.title}</h1>{lesson.description ? <p>{lesson.description}</p> : null}</header>
      {isSafeMediaUrl(lesson.thumbnail_url) ? <a href={lesson.thumbnail_url} target="_blank" rel="noreferrer" className={contentStyles.cover} aria-label="Mở ảnh bài hướng dẫn kích thước gốc"><StoreImage src={lesson.thumbnail_url} alt={lesson.title} fill priority sizes="(max-width: 719px) 100vw, 384px" /></a> : null}
    </div>
    <VideoPlayer url={lesson.video_url} />
    {lesson.videos.length ? <section className={styles.contentBlock}><h2>Video hướng dẫn</h2><div className={contentStyles.lessonVideos}>{lesson.videos.map((video) => <article key={video.id} className={contentStyles.lessonVideo}>
      {isSafeMediaUrl(video.thumbnail_url) ? <div className={contentStyles.videoThumbnail}><StoreImage src={video.thumbnail_url} alt={video.title} fill sizes="(max-width: 700px) 100vw, 720px" /></div> : null}
      <h3>{video.title}</h3>{video.description ? <p>{video.description}</p> : null}<VideoPlayer url={video.video_url}/>
    </article>)}</div></section> : null}
    {lesson.content ? <section className={styles.contentBlock}><h2>Nội dung bài học</h2><p className={styles.dataText}>{lesson.content}</p></section> : null}
    {materialsText ? <JsonViewer title="Nguyên liệu" value={materialsText} /> : <JsonViewer title="Nguyên liệu và dụng cụ cần chuẩn bị" value={legacyMaterials} />}
    {chartText ? <section className={styles.contentBlock}><h2>Chart len</h2><pre className={contentStyles.chartText}>{chartText}</pre></section> : null}
    {steps.length ? <section className={styles.contentBlock}><h2>Các bước thực hiện</h2><ol className={contentStyles.steps}>{steps.map((step, index) => <li className={contentStyles.step} key={`${index}-${step.title ?? "step"}`}>
      <div><h3>{step.title || `Bước ${index + 1}`}</h3>{step.content ? <p>{step.content}</p> : null}</div>
      {isSafeMediaUrl(step.imageUrl) ? <a href={step.imageUrl} target="_blank" rel="noreferrer" className={contentStyles.stepImage} aria-label={`Mở ảnh minh họa bước ${index + 1} kích thước gốc`}><StoreImage src={step.imageUrl} alt={step.title || `Minh họa bước ${index + 1}`} fill sizes="(max-width: 700px) 100vw, 544px" /></a> : null}
    </li>)}</ol></section> : <JsonViewer title="Các bước thực hiện" value={lesson.steps} />}
    {lesson.linkedCharts.length ? <section className={styles.contentBlock}><h2>Chart liên quan</h2><div className={contentStyles.charts}>{lesson.linkedCharts.map((chart) => <Link key={chart.id} href={`/charts/${encodeURIComponent(chart.slug)}`} className={contentStyles.chart}>
      <div className={contentStyles.chartImage}>{isSafeMediaUrl(chart.image_url) ? <StoreImage src={chart.image_url} alt={`Chart ${chart.title}`} fill sizes="140px" /> : null}</div>
      <span><strong>{chart.title}</strong><small>{chart.theme}</small></span>
    </Link>)}</div></section> : null}
    <section className={styles.comments}><h2>Bình luận</h2><LessonCommentForm lessonId={lesson.id} slug={lesson.slug} signedIn={Boolean(viewer)} />
      {comments.error ? <p className={styles.error}>{comments.error}</p> : comments.data?.length ? <ul className={styles.commentList}>{comments.data.map((comment) => <li key={comment.id}><p>{comment.content}</p><time dateTime={comment.created_at}>{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(comment.created_at))}</time>{viewer?.id === comment.user_id ? <span> · Bạn</span> : null}</li>)}</ul> : <p className={styles.formStatus}>Chưa có bình luận. Hãy chia sẻ câu hỏi hoặc kinh nghiệm của bạn.</p>}
    </section>
  </article></main>;
}
