import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { Database } from "@/types/database.types";

/** Chỉ gọi sau khi xác thực Admin; secret key bỏ qua RLS và tuyệt đối không được gửi ra client. */
export function createAdminClient(global?: { fetch: typeof fetch }) {
  const { url } = getSupabaseEnv();
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("Missing SUPABASE_SECRET_KEY. Add the Supabase Secret key to .env.local and restart the Next.js server.");
  }

  return createClient<Database>(url, secretKey, {
    global,
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
