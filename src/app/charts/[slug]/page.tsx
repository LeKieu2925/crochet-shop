import { StoreImage } from "@/components/layout/store-image";
import { RetryDataButton } from "@/components/layout/catalog-navigation";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChartFavoriteButton } from "@/components/learning/learning-actions";
import { JsonViewer, VideoPlayer } from "@/components/learning/learning-components";
import styles from "@/components/learning/learning.module.css";
import { getChartBySlug, getLearningViewer, isChartFavorite, isSafeMediaUrl } from "@/services/learning.service";

export default async function ChartDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getChartBySlug(slug);
  if (result.error) return <main className={styles.page}><div className={styles.container}><div className={styles.error} role="alert"><p>{result.error}</p><RetryDataButton /></div><Link href="/charts">Quay lại thư viện Chart</Link></div></main>;
  if (!result.data) notFound();
  const chart = result.data;
  const viewer = await getLearningViewer();
  const favorite = viewer ? await isChartFavorite(chart.id) : false;
  return <main className={styles.page}><article className={`${styles.container} ${styles.detail}`}>
    <Link href="/charts" className={styles.backLink}>← Thư viện Chart</Link>
    <header className={styles.detailHeader}><p className={styles.eyebrow}>{chart.theme} · {chart.level === "BEGINNER" ? "Cơ bản" : chart.level === "INTERMEDIATE" ? "Trung cấp" : "Nâng cao"}</p><h1>{chart.title}</h1>{chart.description ? <p>{chart.description}</p> : null}</header>
    {chart.gallery.length > 1 ? <section className={styles.contentBlock}><h2>Hình ảnh mẫu chart</h2><div className={styles.grid}>{chart.gallery.map((image, index) => isSafeMediaUrl(image.image_url) ? <a key={image.id} href={image.image_url} target="_blank" rel="noreferrer" className={styles.imageFrame}><StoreImage src={image.image_url} alt={image.alt_text || `${chart.title} · ảnh ${index + 1}`} fill priority={index === 0} sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 33vw" className={styles.imageContain}/></a> : null)}</div></section> : isSafeMediaUrl(chart.image_url) ? <div className={`${styles.heroImage} ${styles.chartHero}`}><StoreImage src={chart.image_url} alt={`Sơ đồ ${chart.title}`} fill priority sizes="(max-width: 900px) 100vw, 900px" /></div> : <div className={styles.placeholder}>Chưa có hình ảnh cho Chart này</div>}
    <p className={styles.resultCount}>{chart.view_count.toLocaleString("vi-VN")} lượt xem · {chart.favoriteCount.toLocaleString("vi-VN")} lượt yêu thích{chart.author ? ` · Tác giả: ${chart.author}` : ""}{chart.source ? ` · Nguồn: ${chart.source}` : ""}</p>
    <ChartFavoriteButton chartId={chart.id} slug={chart.slug} isFavorite={favorite} signedIn={Boolean(viewer)} />
    <VideoPlayer url={chart.linkedVideo?.video_url ?? chart.video_url} />
    {chart.pdf_url && isSafeMediaUrl(chart.pdf_url) ? <section className={styles.contentBlock}><h2>Tài liệu PDF</h2><p><a href={chart.pdf_url} target="_blank" rel="noreferrer">Mở hoặc tải tài liệu PDF</a></p><div className={styles.videoFrame}><iframe src={chart.pdf_url} title={`Tài liệu PDF ${chart.title}`} loading="lazy" /></div></section> : null}
    <JsonViewer title="Nguyên liệu cần chuẩn bị" value={chart.materials} /><JsonViewer title="Ký hiệu Chart" value={chart.symbols} /><JsonViewer title="Nội dung chart" value={chart.instructions} />
    {chart.relatedLessons.length ? <section className={styles.contentBlock}><h2>Bài hướng dẫn liên quan</h2><ul>{chart.relatedLessons.map((lesson) => <li key={lesson.id}><Link href={`/tutorials/${encodeURIComponent(lesson.slug)}`}>{lesson.title}</Link></li>)}</ul></section> : null}
    <section className={styles.contentBlock}><h2>Hỏi Chartbox AI về mẫu này</h2><p>Chartbox có thể dựa vào thông tin ký hiệu, nguyên liệu và hướng dẫn đã công bố để giải thích mẫu.</p><Link href={`/chatbot?chart=${encodeURIComponent(chart.slug)}`}>Mở Chartbox AI cùng chart này →</Link></section>
    <p className={styles.formStatus}>Chart hiện chưa hỗ trợ bình luận hoặc đánh giá trong cấu trúc CSDL.</p>
  </article></main>;
}
