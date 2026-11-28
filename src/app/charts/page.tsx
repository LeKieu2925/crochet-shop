import Link from "next/link";
import { Container } from "@mantine/core";
import { CatalogGrid, CatalogLayout } from "@/components/layout/catalog-layout";
import { ChartCard, LearningFilters, LearningPager } from "@/components/learning/learning-components";
import styles from "@/components/products/products.module.css";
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
  return <main className={styles.page}><Container size="xl">
    <h1 className={styles.heading}>Thư viện Chart</h1>
    <CatalogLayout
      filterTitle="Bộ lọc Chart"
      summary={`${result.data?.count ?? 0} Chart`}
      filters={<LearningFilters action="/charts" query={query} level={level} topic={theme} topics={themes.data ?? []} />}
    >
      {result.error ? <div className={styles.error} role="alert"><p>{result.error}</p><Link href="/charts">Thử lại</Link></div> : result.data?.items.length ? <>
        <CatalogGrid count={result.data.items.length}>{result.data.items.map((chart) => <ChartCard key={chart.id} chart={chart} />)}</CatalogGrid>
        <LearningPager path="/charts" page={result.data.page} pageSize={result.data.pageSize} count={result.data.count} query={{ q: query, level, topic: theme }} />
      </> : <div className={styles.empty}><h2>Chưa có Chart phù hợp</h2>{query || level || theme ? <Link href="/charts">Xóa bộ lọc</Link> : null}</div>}
    </CatalogLayout>
  </Container></main>;
}
