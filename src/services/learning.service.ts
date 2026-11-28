import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database, Json } from "@/types/database.types";

export type Lesson = Database["public"]["Tables"]["lessons"]["Row"];
export type CrochetChart = Database["public"]["Tables"]["charts"]["Row"];
export type LessonHighlight = Pick<Lesson, "id" | "title" | "slug" | "topic" | "level" | "thumbnail_url">;
export type ChartHighlight = Pick<CrochetChart, "id" | "title" | "slug" | "image_url" | "theme" | "level">;
export type LessonComment = Database["public"]["Tables"]["lesson_comments"]["Row"];
export type LearningResult<T> = { data: T; error: null } | { data: null; error: string };
export type LearningViewer = { id: string; name: string };

const lessonColumns = "id, title, slug, description, content, thumbnail_url, video_url, level, topic, materials, steps, is_published, publication_status, view_count, created_at, updated_at";
const chartColumns = "id, title, slug, description, image_url, video_url, theme, level, symbols, materials, instructions, is_published, created_at, updated_at, source, author, pdf_url, pdf_storage_path, view_count, ai_notes, tutorial_media_id";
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

export type TutorialMedia = Database["public"]["Tables"]["tutorial_media"]["Row"];

export async function getStandaloneTutorialVideos(requestedPage: number) {
  const page = validPage(requestedPage);
  try {
    const { data, count, error } = await (await createClient()).from("tutorial_media")
      .select("id, title, description, topic, video_url", { count: "exact" })
      .eq("publication_status", "PUBLISHED")
      .is("lesson_id", null)
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);
    if (error) throw error;
    return { data: { items: data ?? [], count: count ?? 0, page, pageSize }, error: null } as const;
  } catch (error) {
    console.error("Standalone tutorial video query failed:", error);
    return { data: null, error: "Không thể tải danh sách video hướng dẫn." } as const;
  }
}

export type LessonDetail = Lesson & {
  linkedCharts: Pick<CrochetChart, "id" | "title" | "slug" | "image_url" | "theme" | "level">[];
  videos: TutorialMedia[];
};
export async function getLessonBySlug(slug: string): Promise<LearningResult<LessonDetail | null>> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("lessons").select(lessonColumns).eq("slug", slug).eq("is_published", true).maybeSingle();
    if (error) { console.error("Published lesson detail query failed:", error.message); return { data: null, error: "Không thể tải bài hướng dẫn." }; }
    if (!data) return { data: null, error: null };
    const { data: links, error: linkError } = await supabase.from("lesson_chart_links").select("chart_id").eq("lesson_id", data.id);
    if (linkError) console.error("Lesson chart links query failed:", linkError.message);
    const chartIds = (links ?? []).map((link) => link.chart_id);
    const { data: charts, error: chartError } = chartIds.length
      ? await supabase.from("charts").select("id, title, slug, image_url, theme, level").in("id", chartIds).eq("is_published", true)
      : { data: [], error: null };
    if (chartError) console.error("Linked tutorial charts query failed:", chartError.message);
    const { data: videos, error: videoError } = await supabase.from("tutorial_media")
      .select("id, lesson_id, title, description, topic, level, source_type, video_url, storage_key, thumbnail_url, duration_seconds, publication_status, created_at, updated_at")
      .eq("lesson_id", data.id).eq("publication_status", "PUBLISHED")
      .order("created_at", { ascending: false }).order("id", { ascending: false });
    if (videoError) console.error("Published tutorial videos query failed:", videoError.message);
    let viewCount = data.view_count;
    try {
      const { data: nextCount, error: viewError } = await createAdminClient().rpc("increment_published_lesson_view", { p_lesson_id: data.id });
      if (viewError) console.error("Lesson view count increment failed:", viewError.message);
      else if (nextCount !== null) viewCount = nextCount;
    } catch (viewError) { console.error("Lesson view counter is unavailable:", viewError); }
    return { data: { ...data, view_count: viewCount, linkedCharts: charts ?? [], videos: videos ?? [] }, error: null };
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

export type ChartDetail = CrochetChart & {
  gallery: Array<Pick<Database["public"]["Tables"]["chart_images"]["Row"], "id" | "image_url" | "alt_text" | "sort_order">>;
  relatedLessons: Pick<Lesson, "id" | "title" | "slug" | "thumbnail_url">[];
  linkedVideo: TutorialMedia | null;
  favoriteCount: number;
};
export async function getChartBySlug(slug: string): Promise<LearningResult<ChartDetail | null>> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("charts").select(chartColumns).eq("slug", slug).eq("is_published", true).maybeSingle();
    if (error) { console.error("Published chart detail query failed:", error.message); return { data: null, error: "Không thể tải Chart." }; }
    if (!data) return { data: null, error: null };
    const [images, links, video, favoriteCount] = await Promise.all([
      supabase.from("chart_images").select("id, image_url, alt_text, sort_order").eq("chart_id", data.id).order("sort_order").order("id"),
      supabase.from("lesson_chart_links").select("lesson_id").eq("chart_id", data.id),
      data.tutorial_media_id ? supabase.from("tutorial_media").select("id, lesson_id, title, description, topic, level, source_type, video_url, storage_key, thumbnail_url, duration_seconds, publication_status, created_at, updated_at").eq("id", data.tutorial_media_id).eq("publication_status", "PUBLISHED").maybeSingle() : Promise.resolve({ data: null, error: null }),
      countChartFavorites(data.id),
    ]);
    if (images.error) console.error("Published chart gallery query failed:", images.error.message);
    if (links.error) console.error("Published chart lesson links query failed:", links.error.message);
    if (video.error) console.error("Published chart video query failed:", video.error.message);
    const lessonIds = (links.data ?? []).map((link) => link.lesson_id);
    const lessons = lessonIds.length ? await supabase.from("lessons").select("id, title, slug, thumbnail_url").in("id", lessonIds).eq("is_published", true) : { data: [], error: null };
    if (lessons.error) console.error("Published chart related lessons query failed:", lessons.error.message);
    let viewCount = data.view_count;
    try {
      const { data: nextCount, error: viewError } = await createAdminClient().rpc("increment_published_chart_view", { p_chart_id: data.id });
      if (viewError) console.error("Chart view count increment failed:", viewError.message);
      else if (nextCount !== null) viewCount = nextCount;
    } catch (viewError) { console.error("Chart view counter is unavailable:", viewError); }
    return { data: { ...data, view_count: viewCount, gallery: images.data ?? [], relatedLessons: lessons.data ?? [], linkedVideo: video.data ?? null, favoriteCount }, error: null };
  } catch (error) { console.error("Published chart detail request failed:", error); return { data: null, error: "Không thể kết nối để tải Chart." }; }
}

async function countChartFavorites(chartId: string) {
  try {
    const { count, error } = await createAdminClient().from("chart_favorites").select("id", { count: "exact", head: true }).eq("chart_id", chartId);
    if (error) console.error("Chart favorite count query failed:", error.message);
    return count ?? 0;
  } catch (error) { console.error("Chart favorite count is unavailable:", error); return 0; }
}

export async function getPublishedChartAiContextBySlug(slug: string): Promise<string | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 220) return null;
  try {
    const { data, error } = await (await createClient()).from("charts").select("title, theme, level, description, materials, symbols, instructions, ai_notes").eq("slug", slug).eq("is_published", true).maybeSingle();
    if (error) { console.error("Published chart AI context query failed:", error.message); return null; }
    if (!data) return null;
    return JSON.stringify({ title: data.title, theme: data.theme, level: data.level, description: data.description, materials: data.materials, symbols: data.symbols, instructions: data.instructions, curatorNotes: data.ai_notes }).slice(0, 8_000);
  } catch (error) { console.error("Published chart AI context is unavailable:", error); return null; }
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
      // Keep the home page compatible with the original lessons schema. Admin-only
      // publication_status and later view_count columns are not needed for cards.
      supabase.from("lessons").select("id, title, slug, topic, level, thumbnail_url").eq("is_published", true).order("created_at", { ascending: false }).limit(3),
      // These fields are part of the original charts table and are all the card needs.
      supabase.from("charts").select("id, title, slug, image_url, theme, level").eq("is_published", true).order("created_at", { ascending: false }).limit(2),
    ]);
    if (lessons.error) console.error("Home lesson highlights query failed:", lessons.error.message);
    if (charts.error) console.error("Home chart highlights query failed:", charts.error.message);
    return { lessons: lessons.error ? null : lessons.data ?? [], charts: charts.error ? null : charts.data ?? [] };
  } catch (error) {
    console.error("Learning highlights request failed:", error);
    return { lessons: null, charts: null };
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
