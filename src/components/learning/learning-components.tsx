import { CatalogFilterForm, CatalogUpdateLink } from "@/components/layout/catalog-navigation";
import { StoreImage } from "@/components/layout/store-image";
import Link from "next/link";
import type { CrochetChart, Lesson } from "@/services/learning.service";
import { isSafeMediaUrl } from "@/services/learning.service";
import styles from "./learning.module.css";
import catalogStyles from "@/components/products/products.module.css";

const levels: Record<string, string> = { BEGINNER: "Cơ bản", INTERMEDIATE: "Trung cấp", ADVANCED: "Nâng cao" };

export function LearningFilters({ action, query, level, topic, topics, topicLabel = "Chủ đề", searchLabel = "Tìm Chart" }: { action: string; query?: string; level?: string; topic?: string; topics: string[]; topicLabel?: string; searchLabel?: string }) {
  return <CatalogFilterForm key={JSON.stringify([query, level, topic])} action={action} className={catalogStyles.filters}>
    <label className={catalogStyles.filterField}>{searchLabel}<input name="q" type="search" maxLength={100} defaultValue={query} /></label>
    <label className={catalogStyles.filterField}>Cấp độ<select name="level" defaultValue={level ?? ""}><option value="">Tất cả</option><option value="BEGINNER">Cơ bản</option><option value="INTERMEDIATE">Trung cấp</option><option value="ADVANCED">Nâng cao</option></select></label>
    <label className={catalogStyles.filterField}>{topicLabel}<select name="topic" defaultValue={topic ?? ""}><option value="">Tất cả</option>{topics.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
    <div className={catalogStyles.filterActions}><button type="submit">Lọc</button>{query || level || topic ? <CatalogUpdateLink href={action}>Xóa lọc</CatalogUpdateLink> : null}</div>
  </CatalogFilterForm>;
}

export function LessonCard({ lesson }: { lesson: Lesson }) {
  const titleId = `lesson-${lesson.id}`;

  return <article className={styles.lessonCard}>
    <Link href={`/tutorials/${encodeURIComponent(lesson.slug)}`} className={styles.lessonLink} aria-labelledby={titleId}>
      <div className={styles.lessonMedia}>
        <StoreImage src={isSafeMediaUrl(lesson.thumbnail_url) ? lesson.thumbnail_url : null} alt={lesson.title} fill sizes="(max-width: 639px) calc(100vw - 2rem), 256px" />
      </div>
      <div className={styles.lessonCopy}>
        <div className={styles.lessonMeta}>
          <span>{levels[lesson.level]}</span>
          {lesson.topic ? <span>{lesson.topic}</span> : null}
        </div>
        <h2 id={titleId}>{lesson.title}</h2>
        {lesson.description ? <p>{lesson.description}</p> : null}
        <span className={styles.lessonAction}>Mở bài học</span>
      </div>
    </Link>
  </article>;
}

export function ChartCard({ chart }: { chart: CrochetChart }) {
  return <article className={`${styles.card} ${styles.catalogCard}`}>
    <Link href={`/charts/${encodeURIComponent(chart.slug)}`} className={`${styles.imageFrame} ${styles.chartImage}`}>
      {isSafeMediaUrl(chart.image_url) ? <StoreImage src={chart.image_url} alt={`Sơ đồ ${chart.title}`} fill sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 33vw" className={styles.imageContain} /> : <span className={styles.placeholder}>Sơ đồ Chart</span>}
    </Link>
    <div className={styles.cardBody}><span className={styles.badge}>{chart.theme}</span><span className={styles.topic}>{levels[chart.level]}</span><h2><Link href={`/charts/${encodeURIComponent(chart.slug)}`}>{chart.title}</Link></h2><p>{chart.description || "Xem sơ đồ, nguyên liệu và hướng dẫn chi tiết."}</p><Link className={styles.cardLink} href={`/charts/${encodeURIComponent(chart.slug)}`}>Xem Chart →</Link></div>
  </article>;
}

export function LearningPager({ path, page, pageSize, count, query, pageParam = "page", anchor }: { path: string; page: number; pageSize: number; count: number; query: Record<string, string | undefined>; pageParam?: string; anchor?: string }) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages < 2) return null;
  const href = (nextPage: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
    params.set(pageParam, String(nextPage));
    return `${path}?${params.toString()}${anchor ? `#${anchor}` : ""}`;
  };
  return <nav className={styles.pager} aria-label="Phân trang">
    {page > 1 ? <CatalogUpdateLink href={href(page - 1)}>← Trang trước</CatalogUpdateLink> : <span />}
    <span>Trang {page} / {pages}</span>
    {page < pages ? <CatalogUpdateLink href={href(page + 1)}>Trang sau →</CatalogUpdateLink> : <span />}
  </nav>;
}

export function JsonViewer({ title, value }: { title: string; value: unknown }) {
  if (value === null || value === undefined || value === "") return null;
  return <section className={styles.contentBlock}><h2>{title}</h2><JsonValue value={value} /></section>;
}

function JsonValue({ value }: { value: unknown }) {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return <p className={styles.dataText}>{String(value)}</p>;
  if (Array.isArray(value)) return <ol className={styles.dataList}>{value.map((entry, index) => <li key={index}><JsonValue value={entry} /></li>)}</ol>;
  if (value && typeof value === "object") return <dl className={styles.dataObject}>{Object.entries(value).map(([key, entry]) => <div key={key}><dt>{key}</dt><dd><JsonValue value={entry} /></dd></div>)}</dl>;
  return null;
}

export function VideoPlayer({ url }: { url: string | null }) {
  if (!isSafeMediaUrl(url)) return null;
  const embed = youtubeEmbed(url);
  if (embed) return <div className={styles.videoFrame}><iframe src={embed} title="Video hướng dẫn móc len" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div>;
  if (/\.(mp4|webm|ogv)(?:$|\?)/i.test(url)) return <video className={styles.video} controls preload="metadata"><source src={url} /></video>;
  return <p className={styles.videoLink}>Video: <a href={url} target="_blank" rel="noreferrer">Mở video trong tab mới</a></p>;
}

function youtubeEmbed(value: string) {
  try {
    const url = new URL(value);
    let id = "";
    if (url.hostname === "youtu.be") id = url.pathname.slice(1);
    else if (url.hostname === "www.youtube-nocookie.com" && url.pathname.startsWith("/embed/")) id = url.pathname.split("/")[2] ?? "";
    else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
      if (url.pathname === "/watch") id = url.searchParams.get("v") ?? "";
      else if (url.pathname.startsWith("/embed/") || url.pathname.startsWith("/shorts/")) id = url.pathname.split("/")[2] ?? "";
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch { return null; }
}
