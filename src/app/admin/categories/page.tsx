import { requireAdmin } from "@/lib/auth/permissions";
import { getAdminCategoriesWithProductCounts } from "@/services/admin.service";
import { AdminCategoryManager } from "@/components/admin/admin-category-manager";
import styles from "./categories.module.css";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdmin();
  let categories;
  try {
    categories = await getAdminCategoriesWithProductCounts();
  } catch {
    categories = null;
  }

  return <main className="admin-page">
    <h1>Quản lý danh mục</h1>
    <p className={styles.hierarchyNote}>CSDL hiện tại chưa có trường danh mục cha; danh mục cha/con chưa được hỗ trợ.</p>
    {!categories ? <section className="admin-panel">Không thể tải danh mục. Kiểm tra cấu hình Supabase server.</section> : <AdminCategoryManager categories={categories} />}
  </main>;
}
