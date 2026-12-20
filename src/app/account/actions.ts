"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireSignedInUser } from "@/lib/auth/permissions";
import { safeInternalPath } from "@/lib/auth/redirects";
import { ensureUserProfile } from "@/services/account.service";
import type { FavoriteKind } from "@/services/account.service";

import type { AccountActionState } from "@/types/account";

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export async function signInAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const email = readText(formData, "email").toLowerCase();
  const password = formData.get("password");
  const nextPath = safeInternalPath(readText(formData, "next"));

  if (!email || typeof password !== "string" || !password) {
    return { kind: "error", message: "Vui lòng nhập email và mật khẩu." };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error || !data.user) {
      return {
        kind: "error",
        message: error?.message.toLowerCase().includes("not confirmed")
          ? "Email chưa được xác nhận. Hãy kiểm tra hộp thư của bạn."
          : "Email hoặc mật khẩu không chính xác.",
      };
    }

    const profile = await ensureUserProfile(supabase, data.user);
    if (!profile.data) {
      await supabase.auth.signOut();
      return { kind: "error", message: profile.error ?? "Không thể tải hồ sơ tài khoản." };
    }
    if (!profile.data.is_active) {
      await supabase.auth.signOut();
      return { kind: "error", message: "Tài khoản hiện không hoạt động. Vui lòng liên hệ quản trị viên." };
    }
  } catch {
    return { kind: "error", message: "Không thể kết nối dịch vụ đăng nhập. Vui lòng thử lại." };
  }

  redirect(nextPath);
}

export async function signUpAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const fullName = readText(formData, "full_name");
  const email = readText(formData, "email").toLowerCase();
  const password = formData.get("password");
  const confirmation = formData.get("confirm_password");

  if (!fullName || fullName.length > 100) {
    return { kind: "error", message: "Họ tên là bắt buộc và không được quá 100 ký tự." };
  }
  if (!email || typeof password !== "string" || typeof confirmation !== "string") {
    return { kind: "error", message: "Vui lòng điền đầy đủ thông tin." };
  }
  if (!isValidEmail(email)) {
    return { kind: "error", message: "Địa chỉ email không hợp lệ. Vui lòng kiểm tra lại." };
  }
  if (password.length < 8) {
    return { kind: "error", message: "Mật khẩu cần có ít nhất 8 ký tự." };
  }
  if (password !== confirmation) {
    return { kind: "error", message: "Mật khẩu xác nhận chưa khớp." };
  }

  let shouldRedirectToAccount = false;
  try {
    const supabase = await createClient();
    const requestHeaders = await headers();
    const forwardedProtocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const forwardedHost = requestHeaders.get("x-forwarded-host")?.split(",")[0]?.trim();
    const requestOrigin = forwardedHost
      ? `${forwardedProtocol === "http" ? "http" : "https"}://${forwardedHost}`
      : requestHeaders.get("origin");
    const configuredOrigin = new URL(
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      requestOrigin ||
      "http://localhost:3000",
    );
    if (
      !["http:", "https:"].includes(configuredOrigin.protocol) ||
      configuredOrigin.username || configuredOrigin.password ||
      process.env.NODE_ENV === "production" && configuredOrigin.protocol !== "https:"
    ) {
      return { kind: "error", message: "URL xác nhận email chưa hợp lệ. Vui lòng liên hệ quản trị viên." };
    }
    const emailRedirectTo = new URL("/auth/callback?next=/account", configuredOrigin.origin).toString();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo,
      },
    });

    if (error) {
      console.error("Sign up failed:", error.message);
      const errorText = error.message.toLowerCase();
      if (
        errorText.includes("invalid email") ||
        errorText.includes("email address") ||
        errorText.includes("email domain")
      ) {
        return {
          kind: "error",
          message: "Địa chỉ email không hợp lệ hoặc chưa được phép. Vui lòng dùng email Gmail/Outlook hợp lệ.",
        };
      }
      if (errorText.includes("signup is disabled") || errorText.includes("signups not allowed")) {
        return { kind: "error", message: "Dịch vụ đăng ký hiện đang tạm khóa. Vui lòng thử lại sau." };
      }
      if (errorText.includes("rate limit") || errorText.includes("too many")) {
        return {
          kind: "error",
          message: "Supabase đang giới hạn số lần gửi email xác nhận. Hãy đợi khoảng 60 phút rồi thử lại bằng email chưa từng đăng ký.",
        };
      }
      return {
        kind: "error",
        message: error.message.toLowerCase().includes("already registered")
          ? "Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác."
          : "Không thể tạo tài khoản. Hãy kiểm tra email và thử lại.",
      };
    }

    if (data.session && data.user) {
      const profile = await ensureUserProfile(supabase, data.user, fullName);
      if (!profile.data) {
        await supabase.auth.signOut();
        return { kind: "error", message: profile.error ?? "Không thể khởi tạo hồ sơ." };
      }
      shouldRedirectToAccount = true;
    } else {
      return {
        kind: "success",
        message: "Đăng ký thành công. Hãy mở email và xác nhận tài khoản để tiếp tục.",
      };
    }
  } catch (error) {
    console.error("Sign up request failed:", error);
    return { kind: "error", message: "Không thể kết nối dịch vụ đăng ký. Vui lòng thử lại." };
  }

  if (shouldRedirectToAccount) redirect("/account");
  return { kind: "success", message: "Đăng ký thành công." };
}

export async function signOutAction() {
  let signOutFailed = false;
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Sign out failed:", error.message);
      signOutFailed = true;
    }
  } catch (error) {
    console.error("Sign out request failed:", error);
    signOutFailed = true;
  }
  if (signOutFailed) redirect("/account?notice=signout-failed");
  redirect("/account/login?notice=signed-out");
}

export async function updateProfileAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const fullName = readText(formData, "full_name");
  const phone = readText(formData, "phone");
  const defaultAddress = readText(formData, "default_address");

  if (!fullName || fullName.length > 100) {
    return { kind: "error", message: "Họ tên là bắt buộc và không được quá 100 ký tự." };
  }
  if (phone.length > 20) {
    return { kind: "error", message: "Số điện thoại không được quá 20 ký tự." };
  }

  try {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      return { kind: "error", message: "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại." };
    }

    const { error } = await supabase
      .from("user_profiles")
      .update({
        full_name: fullName,
        phone: phone || null,
        default_address: defaultAddress || null,
      })
      .eq("id", authData.user.id);

    if (error) {
      console.error("Profile update failed:", error.message);
      return { kind: "error", message: "Không thể cập nhật hồ sơ lúc này." };
    }

    return { kind: "success", message: "Đã cập nhật hồ sơ." };
  } catch {
    return { kind: "error", message: "Không thể kết nối để cập nhật hồ sơ." };
  }
}

export async function updatePasswordAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const password = formData.get("password");
  const confirmation = formData.get("confirm_password");

  if (typeof password !== "string" || typeof confirmation !== "string" || password.length < 8) {
    return { kind: "error", message: "Mật khẩu mới cần có ít nhất 8 ký tự." };
  }
  if (password !== confirmation) {
    return { kind: "error", message: "Mật khẩu xác nhận chưa khớp." };
  }

  try {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      return { kind: "error", message: "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại." };
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      return { kind: "error", message: "Không thể đổi mật khẩu. Hãy thử lại sau." };
    }

    return { kind: "success", message: "Đã đổi mật khẩu." };
  } catch {
    return { kind: "error", message: "Không thể kết nối để đổi mật khẩu." };
  }
}

export async function removeFavoriteAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const favoriteId = readText(formData, "favorite_id");
  const kindValue = readText(formData, "kind");
  const validKinds: FavoriteKind[] = ["product", "lesson", "chart"];
  if (!favoriteId || !validKinds.includes(kindValue as FavoriteKind)) {
    return { kind: "error", message: "Mục yêu thích không hợp lệ." };
  }

  const { supabase, user } = await requireSignedInUser();
  let error: { message: string } | null = null;

  if (kindValue === "product") {
    ({ error } = await supabase.from("product_favorites").delete().eq("id", favoriteId).eq("user_id", user.id));
  } else if (kindValue === "lesson") {
    ({ error } = await supabase.from("lesson_favorites").delete().eq("id", favoriteId).eq("user_id", user.id));
  } else {
    ({ error } = await supabase.from("chart_favorites").delete().eq("id", favoriteId).eq("user_id", user.id));
  }

  if (error) {
    console.error("Favorite removal failed:", error.message);
    return { kind: "error", message: "Không thể xóa mục yêu thích lúc này." };
  }

  revalidatePath("/account");
  return { kind: "success", message: "Đã xóa khỏi danh sách yêu thích." };
}
