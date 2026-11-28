import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { ensureUserProfile } from "@/services/account.service";

/** Xác minh phiên Auth trên server và trả hồ sơ đã được đọc qua RLS. */
export async function requireSignedInUser(nextPath = "/account") {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    redirect(`/account/login?next=${encodeURIComponent(nextPath)}`);
  }

  const profileResult = await ensureUserProfile(supabase, data.user);
  if (profileResult.error || !profileResult.data) {
    redirect("/account/login?notice=profile-error");
  }
  const profile = profileResult.data;
  if (!profile.is_active) redirect("/account/login?notice=inactive");

  return { supabase, user: data.user, profile };
}

/** Dùng trong Server Component/layout/API dành riêng cho Admin. */
export const requireAdmin = cache(async () => {
  const account = await requireSignedInUser("/admin");

  if (account.profile.role !== "ADMIN") {
    redirect("/account?notice=admin-only");
  }

  return account;
});

/** Kiểm tra role hiện tại để chỉ hiển thị liên kết Admin cho hồ sơ Admin đang hoạt động. */
export async function isCurrentUserAdmin() {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) return false;

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role, is_active")
      .eq("id", authData.user.id)
      .maybeSingle();

    return !profileError && profile?.role === "ADMIN" && profile.is_active;
  } catch {
    return false;
  }
}
