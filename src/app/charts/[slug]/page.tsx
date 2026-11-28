import Link from "next/link";
import { notFound } from "next/navigation";
import { RetryDataButton } from "@/components/layout/catalog-navigation";
import { StoreImage } from "@/components/layout/store-image";
import { ChartFavoriteButton } from "@/components/learning/learning-actions";
import { JsonViewer, VideoPlayer } from "@/components/learning/learning-components";
import learningStyles from "@/components/learning/learning.module.css";
import { getChartBySlug, getLearningViewer, isChartFavorite, isSafeMediaUrl } from "@/services/learning.service";
import styles from "./chart-detail.module.css";

const levels = { BEGINNER: "Cơ bản", INTERMEDIATE: "Trung cấp", ADVANCED: "Nâng cao" };
const count = new Intl.NumberFormat("vi-VN");

export default async function ChartDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getChartBySlug(slug);
  if (result.error) {
    return <main className={styles.page}>
      <Link href="/charts" className={styles.backLink}>← Thư viện Chart</Link>
      <div className={learningStyles.error} role="alert"><p>{result.error}</p><RetryDataButton /></div>
    </main>;
  }
  if (!result.data) notFound();

  const chart = result.data;
  const viewer = await getLearningViewer();
  const favorite = viewer ? await isChartFavorite(chart.id) : false;
  const gallery = chart.gallery.filter((image) => isSafeMediaUrl(image.image_url));
  const cover = gallery[0];
  const coverUrl = cover?.image_url ?? chart.image_url;
  const videoUrl = chart.linkedVideo?.video_url ?? chart.video_url;

  return (
    <main className={styles.page}>
      <Link href="/charts" className={styles.backLink}>← Thư viện Chart</Link>
      <article>
        <header className={styles.hero}>
          <div className={styles.intro}>
            <div className={styles.tags}>
              <span className={learningStyles.badge}>{chart.theme}</span>
              <span className={learningStyles.topic}>{levels[chart.level]}</span>
            </div>
            <h1>{chart.title}</h1>
            {chart.description && <p className={styles.description}>{chart.description}</p>}
            <div className={styles.metadata}>
              <span>{count.format(chart.view_count)} lượt xem</span>
              <span>{count.format(chart.favoriteCount)} lượt yêu thích</span>
              {chart.author && <span>Tác giả: {chart.author}</span>}
              {chart.source && <span>Nguồn: {chart.source}</span>}
            </div>
            <div className={styles.actions}>
              <ChartFavoriteButton chartId={chart.id} slug={chart.slug} isFavorite={favorite} signedIn={Boolean(viewer)} />
              <Link className={styles.askLink} href={`/chatbot?chart=${encodeURIComponent(chart.slug)}`}>Hỏi Chartbox AI <span aria-hidden="true">→</span></Link>
            </div>
          </div>

          {isSafeMediaUrl(coverUrl) ? (
            <a className={styles.preview} href={coverUrl} target="_blank" rel="noreferrer" aria-label="Mở ảnh gốc trong tab mới">
              <StoreImage src={coverUrl} alt={cover?.alt_text || chart.title} fill priority sizes="(max-width: 767px) 94vw, (max-width: 1200px) 46vw, 34rem" />
              <span className={styles.openImage}>Mở ảnh gốc <span aria-hidden="true">↗</span></span>
            </a>
          ) : <div className={styles.preview}>Chưa có hình ảnh cho Chart này</div>}
        </header>

        <div className={styles.content}>
          {gallery.length > 1 && (
            <section className={learningStyles.contentBlock}>
              <h2>Ảnh và sơ đồ</h2>
              <div className={styles.gallery}>
                {gallery.slice(1).map((image, index) => (
                  <a key={image.id} href={image.image_url} target="_blank" rel="noreferrer" className={styles.galleryImage}>
                    <StoreImage src={image.image_url} alt={image.alt_text || `${chart.title} · ảnh ${index + 2}`} fill sizes="(max-width: 640px) 45vw, 18rem" />
                  </a>
                ))}
              </div>
            </section>
          )}
          <JsonViewer title="Nguyên liệu cần chuẩn bị" value={chart.materials} />
          <JsonViewer title="Ký hiệu Chart" value={chart.symbols} />
          <JsonViewer title="Hướng dẫn móc" value={chart.instructions} />
          {isSafeMediaUrl(videoUrl) && (
            <section className={learningStyles.contentBlock}>
              <h2>Video hướng dẫn</h2>
              <VideoPlayer url={videoUrl} />
            </section>
          )}
          {isSafeMediaUrl(chart.pdf_url) && (
            <section className={learningStyles.contentBlock}>
              <h2>Tài liệu PDF</h2>
              <a className={styles.askLink} href={chart.pdf_url} target="_blank" rel="noreferrer">Mở tài liệu PDF <span aria-hidden="true">↗</span></a>
              <div className={`${learningStyles.videoFrame} ${styles.pdf}`}><iframe src={chart.pdf_url} title={`Tài liệu PDF ${chart.title}`} loading="lazy" /></div>
            </section>
          )}
          {chart.relatedLessons.length > 0 && (
            <section className={learningStyles.contentBlock}>
              <h2>Bài hướng dẫn liên quan</h2>
              <ul className={styles.related}>
                {chart.relatedLessons.map((lesson) => <li key={lesson.id}><Link href={`/tutorials/${encodeURIComponent(lesson.slug)}`}>{lesson.title} <span aria-hidden="true">→</span></Link></li>)}
              </ul>
            </section>
          )}
        </div>
      </article>
    </main>
  );
}
