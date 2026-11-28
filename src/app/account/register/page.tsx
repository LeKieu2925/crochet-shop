import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignUpForm } from "@/components/account/account-forms";
import { AccountAuthLayout } from "@/components/account/account-auth-layout";

export default async function AccountRegisterPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/account");

  return (
    <AccountAuthLayout title="Tạo tài khoản" description="Đăng ký bằng email để lưu thông tin và theo dõi đơn hàng.">
      <SignUpForm />
    </AccountAuthLayout>
  );
}
