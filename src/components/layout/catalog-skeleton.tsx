import { Skeleton, Stack } from "@mantine/core";
import { CatalogGrid, CatalogLayout } from "./catalog-layout";
import products from "@/components/products/products.module.css";
import learning from "@/components/learning/learning.module.css";

export function ProductCardSkeleton({ category = true }: { category?: boolean }) {
  return <article className={products.productCard} aria-hidden="true">
    <div className={products.productImageLink}><Skeleton height="100%" radius={0} /></div>
    <div className={products.productInfo}>
      {category ? <div className={products.categoryName}><Skeleton height="1.25rem" width="45%" /></div> : null}
      <div className={products.productName}><Skeleton height="1em" width="75%" /></div>
      <div className={products.priceRow}><Skeleton height="1.5rem" width="40%" /></div>
      <div className={products.stockAvailable}><Skeleton height="1.35em" width="48%" /></div>
    </div>
  </article>;
}

export function CatalogSkeleton({ kind, filterTitle }: { kind: "products" | "charts" | "lessons"; filterTitle: string }) {
  const cards = Array.from({ length: 4 }, (_, index) =>
    kind === "products" ? <ProductCardSkeleton key={index} /> :
    kind === "lessons" ? <article key={index} className={learning.lessonCard}>
      <div className={learning.lessonLink}>
        <div className={learning.lessonMedia}><Skeleton height="100%" radius={0} /></div>
        <Stack className={learning.lessonCopy}>
          <Skeleton height="1.5rem" width="30%" /><Skeleton height="1.5rem" width="70%" />
          <Skeleton height="1rem" width="90%" /><Skeleton height="1rem" width="30%" />
        </Stack>
      </div>
    </article> : <article key={index} className={`${learning.card} ${learning.catalogCard}`}>
      <div className={`${learning.imageFrame} ${learning.chartImage}`}><Skeleton height="100%" radius={0} /></div>
      <div className={learning.cardBody}>
        <Skeleton height="1.5rem" width="32%" /><Skeleton height="1.5rem" width="30%" />
        <Skeleton height="1.5rem" width="100%" /><Skeleton height="2.5rem" width="100%" />
        <Skeleton height="1.25rem" width="40%" />
      </div>
    </article>);

  return <div role="status" aria-label="Đang tải dữ liệu">
    <CatalogLayout filterTitle={filterTitle} loading
      summary={<Skeleton height="1.5rem" width="8rem" />}
      filters={<div className={products.filters} aria-hidden="true">
        {Array.from({ length: kind === "products" ? 6 : 4 }, (_, index) =>
          <Stack gap="xs" key={index}><Skeleton height="1rem" width="55%" /><Skeleton height={44} /></Stack>)}
      </div>}>
      <div aria-hidden="true">
        {kind === "lessons" ? <div className={learning.lessonList}>{cards}</div> :
          <CatalogGrid count={4}>{cards}</CatalogGrid>}
      </div>
    </CatalogLayout>
  </div>;
}
