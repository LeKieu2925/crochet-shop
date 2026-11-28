import { requireAdmin } from "@/lib/auth/permissions";
import { getAllProductsForAdmin, getCategoriesForAdmin, getProductAttributeOptionsForAdmin } from "@/services/product.service";
import { AdminProductTable } from "@/components/admin/admin-product-table";
import { LinkButton } from "@/components/layout/link-button";
import styles from "@/components/admin/admin-catalog.module.css";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdmin();
  const [products, categories, options] = await Promise.all([
    getAllProductsForAdmin(), getCategoriesForAdmin(), getProductAttributeOptionsForAdmin(),
  ]);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Quản lý sản phẩm</h1>
        <LinkButton href="/admin/products/new">Thêm sản phẩm</LinkButton>
      </header>
      {products.error ? <p className={styles.error} role="alert">{products.error}</p> : null}
      {categories.error ? <p className={styles.error} role="alert">{categories.error}</p> : null}
      {options.error ? <p className={styles.error} role="alert">{options.error}</p> : null}
      {!products.error ? <AdminProductTable products={products.data ?? []} categories={categories.data ?? []} options={options.data ?? []} /> : null}
    </main>
  );
}
