import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { safeInternalPath } from "@/lib/auth/redirects";
import { SignInForm } from "@/components/account/account-forms";
import styles from "../account.module.css";

const notices: Record<string, string> = {
  "signed-out": "Đã đăng xuất khỏi tài khoản.",
  "confirmation-failed": "Liên kết xác nhận không hợp lệ hoặc đã hết hạn. Hãy thử đăng nhập lại.",
  "profile-error": "Xác thực thành công nhưng chưa tạo được hồ sơ. Hãy thử đăng nhập lại.",
  inactive: "Tài khoản hiện không hoạt động. Vui lòng liên hệ quản trị viên.",
  "signout-failed": "Không thể kết thúc phiên trên Supabase. Hãy tải lại trang và thử lại.",
};

export default async function AccountLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; notice?: string }>;
}) {
  const params = await searchParams;
  const nextPath = safeInternalPath(params.next);
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user && params.notice !== "inactive" && params.notice !== "profile-error") {
    redirect(nextPath);
  }

  return (
    <main className={styles.page}>
      <section className={styles.authCard} aria-labelledby="account-login-title">
        <h1 id="account-login-title" className={styles.heading}>Đăng nhập</h1>
        <p className={styles.description}>Đăng nhập để quản lý hồ sơ và các hoạt động của bạn.</p>
        {params.notice && notices[params.notice] ? (
          <p className={styles.notice} role="status">{notices[params.notice]}</p>
        ) : null}
        <SignInForm nextPath={nextPath} />
        <p className={styles.formFooter}>
          Quản trị viên? <Link href="/admin-login">Đăng nhập Admin</Link>
        </p>
      </section>
    </main>
  );
}
