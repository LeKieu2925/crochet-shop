import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database.types";
import type { Category, Product, ProductAttributeOption } from "@/types/catalog";

export type ProductFilters = {
  query?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  color?: string;
  material?: string;
  featured?: boolean;
  newest?: boolean;
  limit?: number;
};

export type ProductServiceResult<T> =
  | { data: T; error: null }
  | { data: null; error: string };

const productColumns =
  "id, category_id, name, slug, description, price, original_price, colors, images, stock, material, is_featured, is_new, is_active, created_at, updated_at";

/** Đọc sản phẩm công khai; trạng thái hoạt động vẫn được giới hạn bởi RLS. */
export async function searchProducts(
  filters: ProductFilters = {},
): Promise<ProductServiceResult<Product[]>> {
  if (filters.categoryId && !isUuid(filters.categoryId)) {
    return { data: null, error: "Danh mục lọc không hợp lệ." };
  }
  if ([filters.minPrice, filters.maxPrice].some((value) => value !== undefined && (!Number.isFinite(value) || value < 0))) {
    return { data: null, error: "Khoảng giá không hợp lệ." };
  }
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice) {
    return { data: null, error: "Giá tối thiểu không thể lớn hơn giá tối đa." };
  }

  try {
    const supabase = await createClient();
    const { data: activeCategories, error: categoriesError } = await supabase
      .from("categories")
      .select("id")
      .eq("is_active", true);
    if (categoriesError) {
      console.error("Active product categories query failed:", categoriesError.message);
      return { data: null, error: "Không thể tải danh mục sản phẩm." };
    }
    const activeCategoryIds = (activeCategories ?? []).map((category) => category.id);
    if (activeCategoryIds.length === 0) return { data: [], error: null };
    if (filters.categoryId && !activeCategoryIds.includes(filters.categoryId)) {
      return { data: [], error: null };
    }

    let query = supabase
      .from("products")
      .select(productColumns)
      .in("category_id", activeCategoryIds)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (filters.query) query = query.ilike("name", `%${escapeLike(filters.query)}%`);
    if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
    if (filters.minPrice !== undefined) query = query.gte("price", filters.minPrice);
    if (filters.maxPrice !== undefined) query = query.lte("price", filters.maxPrice);
    if (filters.color) query = query.contains("colors", [filters.color]);
    if (filters.material) query = query.ilike("material", `%${escapeLike(filters.material)}%`);
    if (filters.featured) query = query.eq("is_featured", true);
    if (filters.newest) query = query.eq("is_new", true);

    const { data, error } = await query.limit(clampLimit(filters.limit));
    if (error) {
      console.error("Product catalog query failed:", error.message);
      return { data: null, error: "Không thể tải danh sách sản phẩm." };
    }
    return { data: data ?? [], error: null };
  } catch (error) {
    console.error("Product catalog request failed:", error);
    return { data: null, error: "Không thể kết nối để tải sản phẩm." };
  }
}

export async function getActiveProductBySlug(
  slug: string,
): Promise<ProductServiceResult<Product | null>> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("products")
      .select(productColumns)
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();
    if (error) {
      console.error("Product detail query failed:", error.message);
      return { data: null, error: "Không thể tải chi tiết sản phẩm." };
    }
    if (data) {
      const { data: category, error: categoryError } = await supabase
        .from("categories")
        .select("id")
        .eq("id", data.category_id)
        .eq("is_active", true)
        .maybeSingle();
      if (categoryError) {
        console.error("Product detail category query failed:", categoryError.message);
        return { data: null, error: "Không thể tải danh mục sản phẩm." };
      }
      if (!category) return { data: null, error: null };
    }
    return { data, error: null };
  } catch (error) {
    console.error("Product detail request failed:", error);
    return { data: null, error: "Không thể kết nối để tải sản phẩm." };
  }
}

export async function getProductCategories(): Promise<ProductServiceResult<Category[]>> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, description, image_url, is_active, created_at, updated_at")
      .eq("is_active", true)
      .order("name");
    if (error) {
      console.error("Product categories query failed:", error.message);
      return { data: null, error: "Không thể tải danh mục sản phẩm." };
    }
    return { data: data ?? [], error: null };
  } catch (error) {
    console.error("Product categories request failed:", error);
    return { data: null, error: "Không thể kết nối để tải danh mục." };
  }
}

/** Các truy vấn quản trị dùng khóa bí mật sau khi caller đã xác minh quyền Admin. */
export async function getAllProductsForAdmin(): Promise<ProductServiceResult<Product[]>> {
  try {
    const supabase = createAdminClient();
    const allProducts: Product[] = [];
    const batchSize = 500;

    // Đọc theo từng trang để bộ lọc Admin không bị giới hạn ở 200 sản phẩm.
    for (let from = 0; ; from += batchSize) {
      const { data, error } = await supabase
        .from("products")
        .select(productColumns)
        .order("updated_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, from + batchSize - 1);
      if (error) {
        console.error("Admin product list query failed:", error.message);
        return { data: null, error: "Không thể tải danh sách quản trị sản phẩm." };
      }

      allProducts.push(...(data ?? []));
      if (!data || data.length < batchSize) break;
    }
    return { data: allProducts, error: null };
  } catch (error) {
    const setupError = getAdminSetupError(error);
    if (setupError) return { data: null, error: setupError };
    console.error("Admin product list request failed:", error);
    return { data: null, error: "Chưa cấu hình quyền truy cập quản trị phía server." };
  }
}

export async function getCategoriesForAdmin(): Promise<ProductServiceResult<Category[]>> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, description, image_url, is_active, created_at, updated_at")
      .order("name");
    if (error) {
      console.error("Admin category list query failed:", error.message);
      return { data: null, error: "Không thể tải danh mục." };
    }
    return { data: data ?? [], error: null };
  } catch (error) {
    const setupError = getAdminSetupError(error);
    if (setupError) return { data: null, error: setupError };
    console.error("Admin category list request failed:", error);
    return { data: null, error: "Chưa cấu hình quyền truy cập quản trị phía server." };
  }
}

/** Chỉ lấy lựa chọn nhanh đang hoạt động; caller phải xác minh quyền Admin. */
export async function getProductAttributeOptionsForAdmin(): Promise<ProductServiceResult<ProductAttributeOption[]>> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("product_attribute_options")
      .select("id, option_type, name, hex_code, sort_order, is_active, created_at")
      .eq("is_active", true)
      .order("option_type")
      .order("sort_order")
      .order("name");
    if (error) {
      console.warn("Admin product attribute options query failed:", error.message);
      return { data: null, error: "Không tải được danh sách màu sắc/chất liệu. Hãy kiểm tra migration product_attribute_options." };
    }
    return { data: data ?? [], error: null };
  } catch (error) {
    const setupError = getAdminSetupError(error);
    if (setupError) return { data: null, error: setupError };
    console.warn("Admin product attribute options request failed:", error);
    return { data: null, error: "Không thể tải danh sách lựa chọn nhanh sản phẩm." };
  }
}

export async function saveProduct(
  id: string | null,
  values: Database["public"]["Tables"]["products"]["Insert"],
): Promise<ProductServiceResult<Product>> {
  try {
    const supabase = createAdminClient();
    const request = id
      ? supabase.from("products").update(values).eq("id", id)
      : supabase.from("products").insert(values);
    const { data, error } = await request.select(productColumns).single();
    if (error || !data) {
      console.error("Admin product save failed:", error?.message);
      return { data: null, error: error?.code === "23505"
        ? "Tên đường dẫn sản phẩm đã được sử dụng."
        : "Không thể lưu sản phẩm. Kiểm tra dữ liệu và thử lại." };
    }
    return { data, error: null };
  } catch (error) {
    console.error("Admin product save request failed:", error);
    return { data: null, error: "Chưa cấu hình quyền truy cập quản trị phía server." };
  }
}

export async function deactivateProduct(id: string): Promise<ProductServiceResult<null>> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("products")
      .update({ is_active: false })
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) {
      console.error("Admin product deactivation failed:", error.message);
      return { data: null, error: "Không thể ẩn sản phẩm lúc này." };
    }
    if (!data) return { data: null, error: "Không tìm thấy sản phẩm cần ẩn." };
    return { data: null, error: null };
  } catch (error) {
    console.error("Admin product deactivation request failed:", error);
    return { data: null, error: "Chưa cấu hình quyền truy cập quản trị phía server." };
  }
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

function clampLimit(value: number | undefined) {
  return Math.max(1, Math.min(Math.trunc(value ?? 48) || 48, 100));
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function getAdminSetupError(error: unknown) {
  if (error instanceof Error && error.message.startsWith("Missing SUPABASE_SECRET_KEY.")) {
    return "Thiếu SUPABASE_SECRET_KEY. Hãy thêm Secret key của Supabase vào .env.local rồi khởi động lại máy chủ Next.js.";
  }
  return null;
}
