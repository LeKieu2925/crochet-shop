import { NextResponse } from "next/server";
import { getActiveCategories } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await getActiveCategories();

  if (result.error) {
    const status =
      result.error.code === "SUPABASE_NOT_CONFIGURED" ? 503 : 502;
    return NextResponse.json({ error: result.error.message }, { status });
  }

  return NextResponse.json({ data: result.data });
}
