import Image from "next/image";
import Link from "next/link";
import type { CrochetChart, Lesson } from "@/services/learning.service";
import { isSafeMediaUrl } from "@/services/learning.service";
import styles from "./learning.module.css";

const levels: Record<string, string> = { BEGINNER: "Cơ bản", INTERMEDIATE: "Trung cấp", ADVANCED: "Nâng cao" };

export function LearningFilters({ action, query, level, topic, topics, topicLabel = "Chủ đề" }: { action: string; query?: string; level?: string; topic?: string; topics: string[]; topicLabel?: string }) {
  return <form action={action} method="get" className={styles.filters}>
    <label>Tìm bài học hoặc Chart<input name="q" type="search" maxLength={100} defaultValue={query} placeholder="Nhập từ khóa" /></label>
    <label>Cấp độ<select name="level" defaultValue={level ?? ""}><option value="">Tất cả cấp độ</option><option value="BEGINNER">Cơ bản</option><option value="INTERMEDIATE">Trung cấp</option><option value="ADVANCED">Nâng cao</option></select></label>
    <label>{topicLabel}<select name="topic" defaultValue={topic ?? ""}><option value="">Tất cả</option>{topics.map((item) => <option value={item} key={item}>{item}</option>)}</select></label>
    <div className={styles.filterActions}><button type="submit">Lọc nội dung</button><Link href={action}>Xóa lọc</Link></div>
  </form>;
}

export function LessonCard({ lesson }: { lesson: Lesson }) {
  return <article className={styles.card}>
    <Link href={`/tutorials/${encodeURIComponent(lesson.slug)}`} className={styles.imageFrame}>
      {isSafeMediaUrl(lesson.thumbnail_url) ? <Image src={lesson.thumbnail_url} alt={lesson.title} fill sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 33vw" unoptimized className={styles.image} /> : <span className={styles.placeholder}>Bài học móc len</span>}
    </Link>
    <div className={styles.cardBody}><span className={styles.badge}>{levels[lesson.level]}</span>{lesson.topic ? <span className={styles.topic}>{lesson.topic}</span> : null}<h2><Link href={`/tutorials/${encodeURIComponent(lesson.slug)}`}>{lesson.title}</Link></h2><p>{lesson.description || "Mở bài học để xem nội dung và các bước thực hiện."}</p><Link className={styles.cardLink} href={`/tutorials/${encodeURIComponent(lesson.slug)}`}>Mở bài hướng dẫn →</Link></div>
  </article>;
}

export function ChartCard({ chart }: { chart: CrochetChart }) {
  return <article className={styles.card}>
    <Link href={`/charts/${encodeURIComponent(chart.slug)}`} className={`${styles.imageFrame} ${styles.chartImage}`}>
      {isSafeMediaUrl(chart.image_url) ? <Image src={chart.image_url} alt={`Sơ đồ ${chart.title}`} fill sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 33vw" unoptimized className={styles.imageContain} /> : <span className={styles.placeholder}>Sơ đồ Chart</span>}
    </Link>
    <div className={styles.cardBody}><span className={styles.badge}>{chart.theme}</span><span className={styles.topic}>{levels[chart.level]}</span><h2><Link href={`/charts/${encodeURIComponent(chart.slug)}`}>{chart.title}</Link></h2><p>{chart.description || "Xem sơ đồ, nguyên liệu và hướng dẫn chi tiết."}</p><Link className={styles.cardLink} href={`/charts/${encodeURIComponent(chart.slug)}`}>Xem Chart →</Link></div>
  </article>;
}

export function LearningPager({ path, page, pageSize, count, query }: { path: string; page: number; pageSize: number; count: number; query: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages < 2) return null;
  const href = (nextPage: number) => { const params = new URLSearchParams(); for (const [key, value] of Object.entries(query)) if (value) params.set(key, value); params.set("page", String(nextPage)); return `${path}?${params.toString()}`; };
  return <nav className={styles.pager} aria-label="Phân trang">
    {page > 1 ? <Link href={href(page - 1)}>← Trang trước</Link> : <span />}
    <span>Trang {page} / {pages}</span>
    {page < pages ? <Link href={href(page + 1)}>Trang sau →</Link> : <span />}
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
    else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
      if (url.pathname === "/watch") id = url.searchParams.get("v") ?? "";
      else if (url.pathname.startsWith("/embed/") || url.pathname.startsWith("/shorts/")) id = url.pathname.split("/")[2] ?? "";
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch { return null; }
}
