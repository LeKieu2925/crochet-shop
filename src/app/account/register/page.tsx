import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignUpForm } from "@/components/account/account-forms";
import styles from "../account.module.css";

export default async function AccountRegisterPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/account");

  return (
    <main className={styles.page}>
      <section className={styles.authCard} aria-labelledby="account-register-title">
        <h1 id="account-register-title" className={styles.heading}>Tạo tài khoản</h1>
        <p className={styles.description}>Đăng ký bằng email để lưu thông tin và sử dụng các tính năng dành cho thành viên.</p>
        <SignUpForm />
      </section>
    </main>
  );
}
