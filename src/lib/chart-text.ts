import type { Json } from "@/types/database.types";

export function formatChartText(value: Json | null | undefined): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(formatChartText).filter(Boolean).join("\n");
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => {
      const text = formatChartText(item);
      return text ? [`${key}: ${text}`] : [];
    }).join("\n");
  }
  return value == null ? "" : String(value);
}
