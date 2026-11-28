import Link from "next/link";
import { Container } from "@mantine/core";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth/permissions";
import { getCategoriesForAdmin, getProductAttributeOptionsForAdmin } from "@/services/product.service";
import styles from "../products-admin.module.css";

export const dynamic = "force-dynamic";

export default async function NewAdminProductPage() {
  await requireAdmin();
  const [categories, options] = await Promise.all([getCategoriesForAdmin(), getProductAttributeOptionsForAdmin()]);

  return <main className={styles.page}>
    <Container size="md">
      <Link className={styles.backLink} href="/admin/products">← Danh sách sản phẩm</Link>
      <h1>Thêm sản phẩm</h1>

      {categories.error ? <p className={styles.error}>{categories.error}</p> : null}
      {options.error ? <p className={styles.error}>{options.error}</p> : null}
      {!categories.error ? <section className={styles.formSection}>
        {categories.data?.length ? <ProductForm categories={categories.data} options={options.data ?? []} /> : <p>Hãy tạo danh mục trước khi thêm sản phẩm.</p>}
      </section> : null}
    </Container>
  </main>;
}
