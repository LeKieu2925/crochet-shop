import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureUserProfile } from "@/services/account.service";

/** Xác minh phiên Auth trên server và trả hồ sơ đã được đọc qua RLS. */
export async function requireSignedInUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) redirect("/account/login");

  const profileResult = await ensureUserProfile(supabase, data.user);
  if (profileResult.error || !profileResult.data) {
    redirect("/account/login?notice=profile-error");
  }
  const profile = profileResult.data;
  if (!profile.is_active) redirect("/account/login?notice=inactive");

  return { supabase, user: data.user, profile };
}

/** Dùng trong Server Component/layout/API dành riêng cho Admin. */
export async function requireAdmin() {
  const account = await requireSignedInUser();

  if (account.profile.role !== "ADMIN") {
    redirect("/account?notice=admin-only");
  }

  return account;
}
