import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Category, Product, ServiceResult } from "@/types/catalog";

const categoryColumns =
  "id, name, slug, description, image_url, is_active, created_at, updated_at";
const productColumns =
  "id, category_id, name, slug, description, price, original_price, colors, images, stock, material, is_featured, is_new, is_active, created_at, updated_at";

function configurationError<T>(): ServiceResult<T> {
  return {
    data: null,
    error: {
      code: "SUPABASE_NOT_CONFIGURED",
      message: "Supabase chưa được cấu hình trong môi trường ứng dụng.",
    },
  };
}

function queryError<T>(): ServiceResult<T> {
  return {
    data: null,
    error: {
      code: "SUPABASE_QUERY_FAILED",
      message: "Không thể tải dữ liệu từ Supabase lúc này.",
    },
  };
}

/** Chỉ trả về danh mục đang hoạt động; RLS vẫn được áp dụng ở Supabase. */
export async function getActiveCategories(): Promise<ServiceResult<Category[]>> {
  if (!isSupabaseConfigured()) return configurationError();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("categories")
      .select(categoryColumns)
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (error) {
      console.error("Supabase categories query failed:", error.message);
      return queryError();
    }

    return { data: data ?? [], error: null };
  } catch (error) {
    console.error("Supabase categories request failed:", error);
    return queryError();
  }
}

/** Đọc sản phẩm đang hoạt động theo ngày tạo mới nhất. */
export async function getActiveProducts(
  limit = 24,
): Promise<ServiceResult<Product[]>> {
  if (!isSupabaseConfigured()) return configurationError();

  const safeLimit = Math.max(1, Math.min(Math.trunc(limit) || 24, 50));

  try {
    const supabase = await createClient();
    const { data: categories, error: categoriesError } = await supabase
      .from("categories")
      .select("id")
      .eq("is_active", true);
    if (categoriesError) {
      console.error("Supabase active categories query failed:", categoriesError.message);
      return queryError();
    }
    const categoryIds = (categories ?? []).map((category) => category.id);
    if (categoryIds.length === 0) return { data: [], error: null };

    const { data, error } = await supabase
      .from("products")
      .select(productColumns)
      .in("category_id", categoryIds)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(safeLimit);

    if (error) {
      console.error("Supabase products query failed:", error.message);
      return queryError();
    }

    return { data: data ?? [], error: null };
  } catch (error) {
    console.error("Supabase products request failed:", error);
    return queryError();
  }
}
