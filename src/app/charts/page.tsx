import { Container } from "@mantine/core";
import { CatalogGrid, CatalogLayout } from "@/components/layout/catalog-layout";
import { ChartCard, LearningFilters, LearningPager } from "@/components/learning/learning-components";
import styles from "@/components/products/products.module.css";
import { getChartThemes, searchCharts } from "@/services/learning.service";

type Search = Promise<Record<string, string | string[] | undefined>>;
function first(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] : value; }

export default function ChartsPage({ searchParams }: { searchParams: Search }) {
  return <Suspense fallback={<main className={styles.page}><Container size="xl">
    <h1 className={styles.heading}>Thư viện Chart</h1>
    <CatalogSkeleton kind="charts" filterTitle="Bộ lọc Chart" />
  </Container></main>}>
    <ChartsResults searchParams={searchParams} />
  </Suspense>;
}

async function ChartsResults({ searchParams }: { searchParams: Search }) {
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
      summary={result.data ? `${result.data.count} Chart` : null}
      filters={<LearningFilters action="/charts" query={query} level={level} topic={theme} topics={themes.data ?? []} />}
    >
      {themes.error ? <div className={styles.error} role="alert"><p>{themes.error}</p><RetryDataButton /></div> : null}
      {result.error ? <div className={styles.error} role="alert"><p>{result.error}</p><RetryDataButton /></div> : result.data?.items.length ? <>
        <CatalogGrid count={4}>{result.data.items.map((chart) => <ChartCard key={chart.id} chart={chart} />)}</CatalogGrid>
        <LearningPager path="/charts" page={result.data.page} pageSize={result.data.pageSize} count={result.data.count} query={{ q: query, level, topic: theme }} />
      </> : <div className={styles.empty}><h2>Chưa có Chart phù hợp</h2>{query || level || theme ? <CatalogUpdateLink href="/charts">Xóa bộ lọc</CatalogUpdateLink> : null}</div>}
    </CatalogLayout>
  </Container></main>;
}
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/layout/catalog-skeleton";
import { CatalogUpdateLink, RetryDataButton } from "@/components/layout/catalog-navigation";
