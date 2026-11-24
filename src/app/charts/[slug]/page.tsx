import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChartFavoriteButton } from "@/components/learning/learning-actions";
import { JsonViewer, VideoPlayer } from "@/components/learning/learning-components";
import styles from "@/components/learning/learning.module.css";
import { getChartBySlug, getLearningViewer, isChartFavorite, isSafeMediaUrl } from "@/services/learning.service";

export default async function ChartDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getChartBySlug(slug);
  if (result.error) return <main className={styles.page}><div className={styles.container}><p className={styles.error} role="alert">{result.error}</p><Link href="/charts">Quay lại thư viện Chart</Link></div></main>;
  if (!result.data) notFound();
  const chart = result.data;
  const viewer = await getLearningViewer();
  const favorite = viewer ? await isChartFavorite(chart.id) : false;
  return <main className={styles.page}><article className={`${styles.container} ${styles.detail}`}>
    <Link href="/charts" className={styles.backLink}>← Thư viện Chart</Link>
    <header className={styles.detailHeader}><p className={styles.eyebrow}>{chart.theme} · {chart.level === "BEGINNER" ? "Cơ bản" : chart.level === "INTERMEDIATE" ? "Trung cấp" : "Nâng cao"}</p><h1>{chart.title}</h1>{chart.description ? <p>{chart.description}</p> : null}</header>
    {isSafeMediaUrl(chart.image_url) ? <div className={`${styles.heroImage} ${styles.chartHero}`}><Image src={chart.image_url} alt={`Sơ đồ ${chart.title}`} fill priority sizes="(max-width: 900px) 100vw, 900px" unoptimized /></div> : <div className={styles.placeholder}>Chưa có hình ảnh cho Chart này</div>}
    <ChartFavoriteButton chartId={chart.id} slug={chart.slug} isFavorite={favorite} signedIn={Boolean(viewer)} />
    <VideoPlayer url={chart.video_url} />
    <JsonViewer title="Nguyên liệu cần chuẩn bị" value={chart.materials} /><JsonViewer title="Ký hiệu Chart" value={chart.symbols} /><JsonViewer title="Hướng dẫn thực hiện" value={chart.instructions} />
    <p className={styles.formStatus}>Chart hiện chưa hỗ trợ bình luận hoặc đánh giá trong cấu trúc CSDL.</p>
  </article></main>;
}
