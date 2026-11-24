"use server";

import { revalidatePath } from "next/cache";
import { requireSignedInUser } from "@/lib/auth/permissions";
import type { AccountActionState } from "@/types/account";

function text(formData: FormData, key: string) { const value = formData.get(key); return typeof value === "string" ? value.trim() : ""; }
function isUuid(value: string) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
function validSlug(value: string) { return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 220; }

export async function toggleChartFavoriteAction(_state: AccountActionState, formData: FormData): Promise<AccountActionState> {
  const { supabase, user } = await requireSignedInUser();
  const chartId = text(formData, "chartId"), slug = text(formData, "slug");
  if (!isUuid(chartId) || !validSlug(slug)) return { kind: "error", message: "Chart không hợp lệ." };
  try {
    const { data: chart, error: chartError } = await supabase.from("charts").select("id").eq("id", chartId).eq("is_published", true).maybeSingle();
    if (chartError || !chart) return { kind: "error", message: "Chart không còn được xuất bản." };
    const { data: favorite, error: favoriteError } = await supabase.from("chart_favorites").select("id").eq("user_id", user.id).eq("chart_id", chartId).maybeSingle();
    if (favoriteError) throw favoriteError;
    if (favorite) {
      const { error } = await supabase.from("chart_favorites").delete().eq("id", favorite.id).eq("user_id", user.id);
      if (error) throw error;
      revalidatePath("/account"); revalidatePath(`/charts/${slug}`);
      return { kind: "success", message: "Đã bỏ Chart khỏi danh sách yêu thích." };
    }
    const { error } = await supabase.from("chart_favorites").insert({ user_id: user.id, chart_id: chartId });
    if (error) throw error;
    revalidatePath("/account"); revalidatePath(`/charts/${slug}`);
    return { kind: "success", message: "Đã lưu Chart vào danh sách yêu thích." };
  } catch (error) {
    console.error("Chart favorite update failed:", error);
    return { kind: "error", message: "Không thể cập nhật yêu thích. Hãy thử lại." };
  }
}

export async function addLessonCommentAction(_state: AccountActionState, formData: FormData): Promise<AccountActionState> {
  const { supabase, user } = await requireSignedInUser();
  const lessonId = text(formData, "lessonId"), slug = text(formData, "slug"), content = text(formData, "content");
  if (!isUuid(lessonId) || !validSlug(slug)) return { kind: "error", message: "Bài hướng dẫn không hợp lệ." };
  if (content.length < 2 || content.length > 2000) return { kind: "error", message: "Bình luận cần từ 2 đến 2.000 ký tự." };
  try {
    const { data: lesson, error: lessonError } = await supabase.from("lessons").select("id").eq("id", lessonId).eq("is_published", true).maybeSingle();
    if (lessonError || !lesson) return { kind: "error", message: "Bài hướng dẫn không còn được xuất bản." };
    const { error } = await supabase.from("lesson_comments").insert({ lesson_id: lessonId, user_id: user.id, content });
    if (error) throw error;
    revalidatePath(`/tutorials/${slug}`);
    return { kind: "success", message: "Đã gửi bình luận." };
  } catch (error) {
    console.error("Lesson comment insert failed:", error);
    return { kind: "error", message: "Không thể gửi bình luận. Hãy thử lại." };
  }
}
