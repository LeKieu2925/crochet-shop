import Link from "next/link";
import { Container } from "@mantine/core";
import { ProductCard } from "@/components/products/product-card";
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

  return (
    <main className={styles.page}>
      <Container size="xl">
        <h1 className={styles.heading}>Sản phẩm</h1>
        <p className={styles.intro}>Tìm sản phẩm theo tên, danh mục, giá, màu sắc hoặc chất liệu.</p>
        {categories.error ? <p className={styles.error}>{categories.error}</p> : null}
        <form method="get" className={styles.filters}>
          <label className={styles.filterField}>Tìm sản phẩm<input name="q" type="search" maxLength={100} defaultValue={query} placeholder="Nhập tên sản phẩm" /></label>
          <label className={styles.filterField}>Danh mục<select name="category" defaultValue={categoryId}><option value="">Tất cả danh mục</option>{categories.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
          <label className={styles.filterField}>Giá từ<input name="min" type="number" min="0" step="0.01" defaultValue={single(params.min)} /></label>
          <label className={styles.filterField}>Đến giá<input name="max" type="number" min="0" step="0.01" defaultValue={single(params.max)} /></label>
          <label className={styles.filterField}>Màu sắc<input name="color" maxLength={50} defaultValue={color} placeholder="Ví dụ: xanh" /></label>
          <label className={styles.filterField}>Chất liệu<input name="material" maxLength={100} defaultValue={material} placeholder="Ví dụ: cotton" /></label>
          <div className={styles.filterActions}><button type="submit">Lọc sản phẩm</button><Link href="/products">Xóa lọc</Link></div>
        </form>
        {products.error ? <p className={styles.error}>{products.error}</p> : null}
        {products.data?.length ? <div className={styles.productGrid}>{products.data.map((product) => <ProductCard key={product.id} product={product} categoryName={categoryNames.get(product.category_id)} />)}</div> : !products.error ? <p className={styles.empty}>Chưa có sản phẩm phù hợp với bộ lọc.</p> : null}
      </Container>
    </main>
  );
}
