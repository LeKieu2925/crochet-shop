import Link from "next/link";
import { Container } from "@mantine/core";
import { requireAdmin } from "@/lib/auth/permissions";
import { getAllProductsForAdmin, getCategoriesForAdmin, getProductAttributeOptionsForAdmin } from "@/services/product.service";
import { AdminProductTable } from "@/components/admin/admin-product-table";
import styles from "./products-admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdmin();
  const [products, categories, options] = await Promise.all([
    getAllProductsForAdmin(), getCategoriesForAdmin(), getProductAttributeOptionsForAdmin(),
  ]);

  return (
    <main className={styles.page}>
      <Container size="xl">
        <Link className={styles.backLink} href="/admin">← Khu vực quản trị</Link>
        <h1>Quản lý sản phẩm</h1>
        {products.error ? <p className={styles.error}>{products.error}</p> : null}
        {categories.error ? <p className={styles.error}>{categories.error}</p> : null}
        {options.error ? <p className={styles.error}>{options.error}</p> : null}
        <section aria-label="Danh sách sản phẩm">
          {!products.error ? <AdminProductTable products={products.data ?? []} categories={categories.data ?? []} options={options.data ?? []} /> : null}
        </section>
      </Container>
    </main>
  );
}
