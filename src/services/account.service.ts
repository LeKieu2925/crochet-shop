import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

export type UserProfile = Database["public"]["Tables"]["user_profiles"]["Row"];
export type OrderSummary = Pick<
  Database["public"]["Tables"]["orders"]["Row"],
  "id" | "order_code" | "status" | "total_amount" | "created_at"
>;
export type FavoriteKind = "product" | "lesson" | "chart";
export type FavoriteItem = {
  id: string;
  kind: FavoriteKind;
  title: string;
  createdAt: string;
};

export type AccountServiceResult<T> =
  | { data: T; error: null }
  | { data: null; error: string };

/** Tạo hồ sơ lần đầu khi người dùng đã có phiên Auth hợp lệ. */
export async function ensureUserProfile(
  supabase: SupabaseClient<Database>,
  user: User,
  preferredName?: string,
): Promise<AccountServiceResult<UserProfile>> {
  try {
    const { data: existingProfile, error: selectError } = await supabase
      .from("user_profiles")
      .select("id, full_name, phone, avatar_url, role, default_address, is_active, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle();

    if (selectError) {
      console.error("Could not read the signed-in user's profile:", selectError.message);
      return { data: null, error: "Không thể tải hồ sơ tài khoản lúc này." };
    }

    if (existingProfile) return { data: existingProfile, error: null };

    const metadataName = user.user_metadata?.full_name;
    const fullName =
      preferredName?.trim() ||
      (typeof metadataName === "string" ? metadataName.trim() : "") ||
      user.email?.split("@")[0] ||
      "Người dùng";

    const { data: newProfile, error: insertError } = await supabase
      .from("user_profiles")
      .insert({ id: user.id, full_name: fullName })
      .select("id, full_name, phone, avatar_url, role, default_address, is_active, created_at, updated_at")
      .single();

    if (insertError || !newProfile) {
      console.error("Could not create the signed-in user's profile:", insertError?.message);
      return { data: null, error: "Đăng nhập được nhưng chưa khởi tạo được hồ sơ. Hãy thử tải lại." };
    }

    return { data: newProfile, error: null };
  } catch (error) {
    console.error("Profile request failed:", error);
    return { data: null, error: "Không thể kết nối để tải hồ sơ tài khoản." };
  }
}

/** Lịch sử đơn hàng được RLS giới hạn theo user_id của phiên hiện tại. */
export async function getRecentOrders(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<AccountServiceResult<OrderSummary[]>> {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select("id, order_code, status, total_amount, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      console.error("Order history query failed:", error.message);
      return { data: null, error: "Không thể tải lịch sử đơn hàng." };
    }
    return { data: data ?? [], error: null };
  } catch (error) {
    console.error("Order history request failed:", error);
    return { data: null, error: "Không thể kết nối để tải lịch sử đơn hàng." };
  }
}

/** Đọc các mục yêu thích của chính tài khoản đang đăng nhập. */
export async function getFavoriteItems(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<AccountServiceResult<FavoriteItem[]>> {
  try {
    const [productFavorites, lessonFavorites, chartFavorites] = await Promise.all([
      supabase.from("product_favorites").select("id, product_id, created_at").eq("user_id", userId),
      supabase.from("lesson_favorites").select("id, lesson_id, created_at").eq("user_id", userId),
      supabase.from("chart_favorites").select("id, chart_id, created_at").eq("user_id", userId),
    ]);

    const favoritesError =
      productFavorites.error ?? lessonFavorites.error ?? chartFavorites.error;
    if (favoritesError) {
      console.error("Favorites query failed:", favoritesError.message);
      return { data: null, error: "Không thể tải danh sách yêu thích." };
    }

    const products = productFavorites.data ?? [];
    const lessons = lessonFavorites.data ?? [];
    const charts = chartFavorites.data ?? [];
    const [productRows, lessonRows, chartRows] = await Promise.all([
      products.length
        ? supabase.from("products").select("id, name").in("id", products.map((item) => item.product_id))
        : Promise.resolve({ data: [], error: null }),
      lessons.length
        ? supabase.from("lessons").select("id, title").in("id", lessons.map((item) => item.lesson_id))
        : Promise.resolve({ data: [], error: null }),
      charts.length
        ? supabase.from("charts").select("id, title").in("id", charts.map((item) => item.chart_id))
        : Promise.resolve({ data: [], error: null }),
    ]);

    const contentError = productRows.error ?? lessonRows.error ?? chartRows.error;
    if (contentError) {
      console.error("Favorite content query failed:", contentError.message);
      return { data: null, error: "Không thể tải nội dung yêu thích." };
    }

    const productTitles = new Map((productRows.data ?? []).map((item) => [item.id, item.name]));
    const lessonTitles = new Map((lessonRows.data ?? []).map((item) => [item.id, item.title]));
    const chartTitles = new Map((chartRows.data ?? []).map((item) => [item.id, item.title]));
    const items: FavoriteItem[] = [
      ...products.map((item) => ({
        id: item.id,
        kind: "product" as const,
        title: productTitles.get(item.product_id) ?? "Sản phẩm không còn hiển thị",
        createdAt: item.created_at,
      })),
      ...lessons.map((item) => ({
        id: item.id,
        kind: "lesson" as const,
        title: lessonTitles.get(item.lesson_id) ?? "Bài hướng dẫn không còn hiển thị",
        createdAt: item.created_at,
      })),
      ...charts.map((item) => ({
        id: item.id,
        kind: "chart" as const,
        title: chartTitles.get(item.chart_id) ?? "Chart không còn hiển thị",
        createdAt: item.created_at,
      })),
    ];

    items.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    return { data: items, error: null };
  } catch (error) {
    console.error("Favorites request failed:", error);
    return { data: null, error: "Không thể kết nối để tải danh sách yêu thích." };
  }
}
