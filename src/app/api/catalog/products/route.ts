import { NextResponse, type NextRequest } from "next/server";
import { getActiveProducts } from "@/services/catalog.service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestedLimit = Number(request.nextUrl.searchParams.get("limit"));
  const limit = Number.isFinite(requestedLimit) ? requestedLimit : 24;
  const result = await getActiveProducts(limit);

  if (result.error) {
    const status =
      result.error.code === "SUPABASE_NOT_CONFIGURED" ? 503 : 502;
    return NextResponse.json({ error: result.error.message }, { status });
  }

  return NextResponse.json({ data: result.data });
}
