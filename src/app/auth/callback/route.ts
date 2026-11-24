import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeInternalPath } from "@/lib/auth/redirects";
import { ensureUserProfile } from "@/services/account.service";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const nextPath = safeInternalPath(request.nextUrl.searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(
      new URL("/account/login?notice=confirmation-failed", request.url),
    );
  }

  const supabase = await createClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    return NextResponse.redirect(
      new URL("/account/login?notice=confirmation-failed", request.url),
    );
  }

  const { data: authData, error: userError } = await supabase.auth.getUser();
  if (userError || !authData.user) {
    return NextResponse.redirect(
      new URL("/account/login?notice=confirmation-failed", request.url),
    );
  }

  const profile = await ensureUserProfile(supabase, authData.user);
  if (!profile.data) {
    await supabase.auth.signOut();
    return NextResponse.redirect(
      new URL("/account/login?notice=profile-error", request.url),
    );
  }
  if (!profile.data.is_active) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/account/login?notice=inactive", request.url));
  }

  return NextResponse.redirect(new URL(nextPath, request.url));
}
