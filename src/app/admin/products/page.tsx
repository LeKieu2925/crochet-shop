import Link from "next/link";
import { Container } from "@mantine/core";
import { requireAdmin } from "@/lib/auth/permissions";
import { getAllProductsForAdmin, getCategoriesForAdmin } from "@/services/product.service";
import { ProductDeactivateForm, ProductForm } from "@/components/admin/product-form";
import { ProductCard } from "@/components/products/product-card";
import productStyles from "@/components/products/products.module.css";
import styles from "./products-admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdmin();
  const [products, categories] = await Promise.all([getAllProductsForAdmin(), getCategoriesForAdmin()]);

  return (
    <main className={styles.page}>
      <Container size="xl">
        <Link href="/admin">← Khu vực quản trị</Link>
        <h1>Quản lý sản phẩm</h1>
        {products.error ? <p className={productStyles.error}>{products.error}</p> : null}
        {categories.error ? <p className={productStyles.error}>{categories.error}</p> : null}
        <section className={styles.formSection}>
          <h2>Thêm sản phẩm</h2>
          <ProductForm categories={categories.data ?? []} />
        </section>
        <h2>Danh sách sản phẩm {products.data ? `(${products.data.length})` : ""}</h2>
        {!products.error && products.data?.length === 0 ? <p>Chưa có sản phẩm trong CSDL.</p> : null}
        <div className={styles.productList}>
          {products.data?.map((product) => (
            <section key={product.id} className={styles.productEditor}>
              <div className={productStyles.productGrid}><ProductCard product={product} categoryName={categories.data?.find((category) => category.id === product.category_id)?.name} /></div>
              <details className={styles.details}><summary>Chỉnh sửa {product.name}</summary><ProductForm product={product} categories={categories.data ?? []} /></details>
              {product.is_active ? <ProductDeactivateForm id={product.id} /> : <p>Sản phẩm đã ẩn; dữ liệu và ảnh được giữ lại.</p>}
            </section>
          ))}
        </div>
      </Container>
    </main>
  );
}
