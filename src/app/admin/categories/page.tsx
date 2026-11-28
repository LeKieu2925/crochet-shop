import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminCategoriesWithProductCounts } from "@/services/admin.service";
import { AdminCategoryManager } from "@/components/admin/admin-category-manager";
import styles from "@/components/admin/admin-catalog.module.css";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdmin();
  let categories;
  try {
    categories = await getAdminCategoriesWithProductCounts();
  } catch {
    categories = null;
  }

  return <main className={styles.page}>
    {categories ? <AdminCategoryManager categories={categories} /> : <>
      <header className={styles.header}><h1>Quản lý danh mục</h1></header>
      <p className={styles.error} role="alert">Không thể tải danh mục.</p>
    </>}
  </main>;
}
