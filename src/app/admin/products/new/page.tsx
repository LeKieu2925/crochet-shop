import { LinkButton } from "@/components/layout/link-button";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth/permissions";
import { getCategoriesForAdmin, getProductAttributeOptionsForAdmin } from "@/services/product.service";
import styles from "@/components/admin/admin-catalog.module.css";

export const dynamic = "force-dynamic";

export default async function NewAdminProductPage() {
  await requireAdmin();
  const [categories, options] = await Promise.all([getCategoriesForAdmin(), getProductAttributeOptionsForAdmin()]);

  return <main className={styles.page}>
    <header className={styles.header}>
      <h1>Thêm sản phẩm</h1>
      <LinkButton href="/admin/products" variant="default">Danh sách sản phẩm</LinkButton>
    </header>

    {categories.error ? <p className={styles.error} role="alert">{categories.error}</p> : null}
    {options.error ? <p className={styles.error} role="alert">{options.error}</p> : null}
    {!categories.error && (categories.data?.length
      ? <ProductForm categories={categories.data} options={options.data ?? []} />
      : <div className={`${styles.panel} ${styles.empty}`}>
          <p>Cần có danh mục để thêm sản phẩm.</p>
          <LinkButton href="/admin/categories" variant="light" mt="sm">Quản lý danh mục</LinkButton>
        </div>)}
  </main>;
}
