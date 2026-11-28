import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignInForm } from "@/components/account/account-forms";
import styles from "@/app/account/account.module.css";
import adminStyles from "./admin-login.module.css";

export default async function AdminLoginPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/admin");

  return (
    <main className={styles.page}>
      <section className={`${styles.authCard} ${adminStyles.card}`} aria-labelledby="admin-login-title">
        <p className={adminStyles.eyebrow}>CROCHET SHOP · ADMIN</p>
        <h1 id="admin-login-title" className={styles.heading}>Đăng nhập quản trị</h1>
        <p className={styles.description}>
          Dùng tài khoản đã được cấp quyền Admin để quản lý cửa hàng. Tài khoản khách hàng không thể truy cập khu vực này.
        </p>
        <SignInForm nextPath="/admin" adminLogin />
      </section>
    </main>
  );
}
