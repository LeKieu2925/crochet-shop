import Link from "next/link";
import { ChartCard, LearningFilters, LearningPager } from "@/components/learning/learning-components";
import styles from "@/components/learning/learning.module.css";
import { getChartThemes, searchCharts } from "@/services/learning.service";

type Search = Promise<Record<string, string | string[] | undefined>>;
function first(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] : value; }

export default async function ChartsPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const query = first(params.q)?.slice(0, 100) ?? "";
  const level = first(params.level) ?? "";
  const theme = first(params.topic) ?? "";
  const page = Number(first(params.page) ?? 1);
  const [result, themes] = await Promise.all([searchCharts({ query, theme, level, page }), getChartThemes()]);
  return <main className={styles.page}><div className={styles.container}>
    <header className={styles.pageHeader}><p className={styles.eyebrow}>THƯ VIỆN CHART</p><h1>Sơ đồ cho dự án tiếp theo</h1><p>Tìm Chart theo chủ đề hoặc cấp độ. Mở từng sơ đồ để xem hình ảnh, nguyên liệu và hướng dẫn.</p></header>
    <LearningFilters action="/charts" query={query} level={level} topic={theme} topics={themes.data ?? []} topicLabel="Chủ đề Chart" />
    {result.error ? <p className={styles.error} role="alert">{result.error}</p> : result.data?.items.length ? <>
      <p className={styles.resultCount}>{result.data.count} Chart</p><div className={styles.grid}>{result.data.items.map((chart) => <ChartCard key={chart.id} chart={chart} />)}</div>
      <LearningPager path="/charts" page={result.data.page} pageSize={result.data.pageSize} count={result.data.count} query={{ q: query, level, topic: theme }} />
    </> : <section className={styles.empty}><h2>Chưa có Chart phù hợp</h2><p>Thử bỏ bớt bộ lọc hoặc xem lại thư viện.</p><Link href="/charts">Xóa bộ lọc</Link></section>}
  </div></main>;
}
