import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/types/database.types";

export type Lesson = Database["public"]["Tables"]["lessons"]["Row"];
export type CrochetChart = Database["public"]["Tables"]["charts"]["Row"];
export type LessonComment = Database["public"]["Tables"]["lesson_comments"]["Row"];
export type LearningResult<T> = { data: T; error: null } | { data: null; error: string };
export type LearningViewer = { id: string; name: string };

const lessonColumns = "id, title, slug, description, content, thumbnail_url, video_url, level, topic, materials, steps, is_published, created_at, updated_at";
const chartColumns = "id, title, slug, description, image_url, video_url, theme, level, symbols, materials, instructions, is_published, created_at, updated_at";
const pageSize = 12;

export async function searchLessons(filters: { query?: string; level?: string; topic?: string; page?: number }) {
  try {
    const supabase = await createClient();
    let request = supabase.from("lessons").select(lessonColumns, { count: "exact" }).eq("is_published", true).order("created_at", { ascending: false }).order("id", { ascending: false });
    if (filters.query) request = request.ilike("title", `%${escapeLike(filters.query)}%`);
    if (isSkillLevel(filters.level)) request = request.eq("level", filters.level);
    if (filters.topic) request = request.eq("topic", filters.topic);
    const page = validPage(filters.page);
    const { data, count, error } = await request.range((page - 1) * pageSize, page * pageSize - 1);
    if (error) {
      console.error("Published lesson query failed:", error.message);
      return { data: null, error: "Không thể tải danh sách bài hướng dẫn." } as const;
    }
    return { data: { items: data ?? [], count: count ?? 0, page, pageSize }, error: null } as const;
  } catch (error) {
    console.error("Published lesson request failed:", error);
    return { data: null, error: "Không thể kết nối để tải bài hướng dẫn." } as const;
  }
}

export async function getLessonTopics(): Promise<LearningResult<string[]>> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("lessons").select("topic").eq("is_published", true).not("topic", "is", null).order("topic").limit(500);
    if (error) return { data: null, error: "Không thể tải chủ đề bài học." };
    return { data: [...new Set((data ?? []).flatMap((row) => row.topic ? [row.topic] : []))], error: null };
  } catch { return { data: null, error: "Không thể tải chủ đề bài học." }; }
}

export async function getLessonBySlug(slug: string): Promise<LearningResult<Lesson | null>> {
  try {
    const { data, error } = await (await createClient()).from("lessons").select(lessonColumns).eq("slug", slug).eq("is_published", true).maybeSingle();
    if (error) { console.error("Published lesson detail query failed:", error.message); return { data: null, error: "Không thể tải bài hướng dẫn." }; }
    return { data, error: null };
  } catch (error) { console.error("Published lesson detail request failed:", error); return { data: null, error: "Không thể kết nối để tải bài hướng dẫn." }; }
}

export async function getLessonComments(lessonId: string): Promise<LearningResult<LessonComment[]>> {
  try {
    const { data, error } = await (await createClient()).from("lesson_comments").select("id, user_id, lesson_id, content, is_visible, created_at, updated_at").eq("lesson_id", lessonId).eq("is_visible", true).order("created_at", { ascending: false }).limit(50);
    if (error) { console.error("Lesson comments query failed:", error.message); return { data: null, error: "Không thể tải bình luận." }; }
    return { data: data ?? [], error: null };
  } catch (error) { console.error("Lesson comments request failed:", error); return { data: null, error: "Không thể tải bình luận." }; }
}

export async function searchCharts(filters: { query?: string; theme?: string; level?: string; page?: number }) {
  try {
    const supabase = await createClient();
    let request = supabase.from("charts").select(chartColumns, { count: "exact" }).eq("is_published", true).order("created_at", { ascending: false }).order("id", { ascending: false });
    if (filters.query) request = request.ilike("title", `%${escapeLike(filters.query)}%`);
    if (filters.theme) request = request.eq("theme", filters.theme);
    if (isSkillLevel(filters.level)) request = request.eq("level", filters.level);
    const page = validPage(filters.page);
    const { data, count, error } = await request.range((page - 1) * pageSize, page * pageSize - 1);
    if (error) {
      console.error("Published chart query failed:", error.message);
      return { data: null, error: "Không thể tải thư viện Chart." } as const;
    }
    return { data: { items: data ?? [], count: count ?? 0, page, pageSize }, error: null } as const;
  } catch (error) {
    console.error("Published chart request failed:", error);
    return { data: null, error: "Không thể kết nối để tải thư viện Chart." } as const;
  }
}

export async function getChartThemes(): Promise<LearningResult<string[]>> {
  try {
    const { data, error } = await (await createClient()).from("charts").select("theme").eq("is_published", true).order("theme").limit(500);
    if (error) return { data: null, error: "Không thể tải chủ đề Chart." };
    return { data: [...new Set((data ?? []).map((row) => row.theme))], error: null };
  } catch { return { data: null, error: "Không thể tải chủ đề Chart." }; }
}

export async function getChartBySlug(slug: string): Promise<LearningResult<CrochetChart | null>> {
  try {
    const { data, error } = await (await createClient()).from("charts").select(chartColumns).eq("slug", slug).eq("is_published", true).maybeSingle();
    if (error) { console.error("Published chart detail query failed:", error.message); return { data: null, error: "Không thể tải Chart." }; }
    return { data, error: null };
  } catch (error) { console.error("Published chart detail request failed:", error); return { data: null, error: "Không thể kết nối để tải Chart." }; }
}

export async function isChartFavorite(chartId: string) {
  try {
    const supabase = await createClient();
    const viewer = await getLearningViewer(supabase);
    if (!viewer) return false;
    const { data, error } = await supabase.from("chart_favorites").select("id").eq("user_id", viewer.id).eq("chart_id", chartId).maybeSingle();
    if (error) { console.error("Chart favorite query failed:", error.message); return false; }
    return Boolean(data);
  } catch { return false; }
}

export async function getLearningViewer(client?: Awaited<ReturnType<typeof createClient>>): Promise<LearningViewer | null> {
  try {
    const supabase = client ?? await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return null;
    const { data: profile, error } = await supabase.from("user_profiles").select("id, full_name, is_active").eq("id", auth.user.id).maybeSingle();
    if (error || !profile?.is_active) return null;
    return { id: profile.id, name: profile.full_name };
  } catch { return null; }
}

export async function getLearningHighlights() {
  try {
    const supabase = await createClient();
    const [lessons, charts] = await Promise.all([
      supabase.from("lessons").select(lessonColumns).eq("is_published", true).order("created_at", { ascending: false }).limit(3),
      supabase.from("charts").select(chartColumns).eq("is_published", true).order("created_at", { ascending: false }).limit(2),
    ]);
    if (lessons.error) console.error("Home lesson highlights query failed:", lessons.error.message);
    if (charts.error) console.error("Home chart highlights query failed:", charts.error.message);
    return { lessons: lessons.data ?? [], charts: charts.data ?? [] };
  } catch (error) {
    console.error("Learning highlights request failed:", error);
    return { lessons: [], charts: [] };
  }
}

export function isSafeMediaUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try { const url = new URL(value); return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password; } catch { return false; }
}

export function jsonText(value: Json | null) {
  if (value === null) return "";
  if (typeof value === "string") return value;
  return JSON.stringify(value, null, 2);
}

function escapeLike(value: string) { return value.replace(/[\\%_]/g, "\\$&"); }
function validPage(page: number | undefined) { return Number.isSafeInteger(page) && page! > 0 ? Math.min(page!, 1_000_000) : 1; }
function isSkillLevel(value: string | undefined): value is Database["public"]["Enums"]["skill_level"] { return value === "BEGINNER" || value === "INTERMEDIATE" || value === "ADVANCED"; }
