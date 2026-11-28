import Form from "next/form";
import Link from "next/link";
import { Container } from "@mantine/core";
import { ProductCard } from "@/components/products/product-card";
import { CatalogGrid, CatalogLayout } from "@/components/layout/catalog-layout";
import styles from "@/components/products/products.module.css";
import { getProductCategories, searchProducts } from "@/services/product.service";

type SearchValue = string | string[] | undefined;
type SearchParams = Promise<Record<string, SearchValue>>;

function single(value: SearchValue) {
  return typeof value === "string" ? value.trim() : "";
}

function nonNegativeNumber(value: string) {
  if (!value) return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = single(params.q).slice(0, 100);
  const categoryId = single(params.category);
  const color = single(params.color).slice(0, 50);
  const material = single(params.material).slice(0, 100);
  const minPrice = nonNegativeNumber(single(params.min));
  const maxPrice = nonNegativeNumber(single(params.max));
  const [products, categories] = await Promise.all([
    searchProducts({ query, categoryId, minPrice, maxPrice, color, material, limit: 100 }),
    getProductCategories(),
  ]);
  const categoryNames = new Map((categories.data ?? []).map((category) => [category.id, category.name]));

  const filters = <Form key={JSON.stringify([query, categoryId, color, material, minPrice, maxPrice])} action="/products" className={styles.filters}>
          <label className={styles.filterField}>Tìm sản phẩm<input name="q" type="search" maxLength={100} defaultValue={query} placeholder="Nhập tên sản phẩm" /></label>
          <label className={styles.filterField}>Danh mục<select name="category" defaultValue={categoryId}><option value="">Tất cả danh mục</option>{categories.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <div className={styles.priceFields}>
            <label className={styles.filterField}>Giá từ<input name="min" type="number" min="0" step="0.01" defaultValue={single(params.min)} /></label>
            <label className={styles.filterField}>Đến giá<input name="max" type="number" min="0" step="0.01" defaultValue={single(params.max)} /></label>
          </div>
          <label className={styles.filterField}>Màu sắc<input name="color" maxLength={50} defaultValue={color} placeholder="Ví dụ: xanh" /></label>
          <label className={styles.filterField}>Chất liệu<input name="material" maxLength={100} defaultValue={material} placeholder="Ví dụ: cotton" /></label>
          <div className={styles.filterActions}><button type="submit">Lọc sản phẩm</button><Link href="/products">Xóa lọc</Link></div>
        </Form>;

  return (
    <main className={styles.page}>
      <Container size="xl">
        <h1 className={styles.heading}>Sản phẩm</h1>
        {categories.error ? <p className={styles.error} role="alert">{categories.error}</p> : null}
        <CatalogLayout filters={filters} filterTitle="Bộ lọc sản phẩm" summary={`${products.data?.length ?? 0} sản phẩm${query ? ` cho “${query}”` : ""}`}>
            {products.error ? <div className={styles.error} role="alert"><p>{products.error}</p><Link href="/products">Thử lại</Link></div> : null}
            {products.data?.length ? <CatalogGrid count={products.data.length}>{products.data.map((product) => <ProductCard key={product.id} product={product} categoryName={categoryNames.get(product.category_id)} />)}</CatalogGrid> : !products.error ? (
              <div className={styles.empty}><h2>Chưa tìm thấy sản phẩm</h2><p>Thử đổi từ khóa hoặc xóa bộ lọc.</p><Link href="/products">Xem tất cả sản phẩm</Link></div>
            ) : null}
        </CatalogLayout>
      </Container>
    </main>
  );
}
