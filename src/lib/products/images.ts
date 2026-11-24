import type { Json } from "@/types/database.types";

/** Đọc URL ảnh từ JSONB theo định dạng mảng URL đã lưu trong cột products.images. */
export function getProductImageUrls(value: Json): string[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((entry) => {
    if (typeof entry === "string" && isHttpUrl(entry)) return [entry];
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const url = entry.url;
      return typeof url === "string" && isHttpUrl(url) ? [url] : [];
    }
    return [];
  });
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
