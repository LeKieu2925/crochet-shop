import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonViewer, VideoPlayer } from "@/components/learning/learning-components";
import { LessonCommentForm } from "@/components/learning/learning-actions";
import styles from "@/components/learning/learning.module.css";
import { getLearningViewer, getLessonBySlug, getLessonComments, isSafeMediaUrl } from "@/services/learning.service";

export default async function TutorialDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getLessonBySlug(slug);
  if (result.error) return <main className={styles.page}><div className={styles.container}><p className={styles.error} role="alert">{result.error}</p><Link href="/tutorials">Quay lại bài hướng dẫn</Link></div></main>;
  if (!result.data) notFound();
  const lesson = result.data;
  const [comments, viewer] = await Promise.all([getLessonComments(lesson.id), getLearningViewer()]);
  return <main className={styles.page}><article className={`${styles.container} ${styles.detail}`}>
    <Link href="/tutorials" className={styles.backLink}>← Tất cả bài hướng dẫn</Link>
    <header className={styles.detailHeader}><p className={styles.eyebrow}>{lesson.topic || "Bài học móc len"} · {lesson.level === "BEGINNER" ? "Cơ bản" : lesson.level === "INTERMEDIATE" ? "Trung cấp" : "Nâng cao"}</p><h1>{lesson.title}</h1>{lesson.description ? <p>{lesson.description}</p> : null}</header>
    {isSafeMediaUrl(lesson.thumbnail_url) ? <div className={styles.heroImage}><Image src={lesson.thumbnail_url} alt={lesson.title} fill priority sizes="(max-width: 900px) 100vw, 900px" unoptimized /></div> : null}
    <VideoPlayer url={lesson.video_url} />
    {lesson.content ? <section className={styles.contentBlock}><h2>Nội dung bài học</h2><p className={styles.dataText}>{lesson.content}</p></section> : null}
    <JsonViewer title="Nguyên liệu cần chuẩn bị" value={lesson.materials} /><JsonViewer title="Các bước thực hiện" value={lesson.steps} />
    <section className={styles.comments}><h2>Bình luận</h2><LessonCommentForm lessonId={lesson.id} slug={lesson.slug} signedIn={Boolean(viewer)} />
      {comments.error ? <p className={styles.error}>{comments.error}</p> : comments.data?.length ? <ul className={styles.commentList}>{comments.data.map((comment) => <li key={comment.id}><p>{comment.content}</p><time dateTime={comment.created_at}>{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(comment.created_at))}</time>{viewer?.id === comment.user_id ? <span> · Bạn</span> : null}</li>)}</ul> : <p className={styles.formStatus}>Chưa có bình luận. Hãy chia sẻ câu hỏi hoặc kinh nghiệm của bạn.</p>}
    </section>
  </article></main>;
}
