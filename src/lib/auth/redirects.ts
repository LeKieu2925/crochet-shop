const internalOrigin = "https://crochet-shop.invalid";

/** Chỉ cho phép điều hướng nội bộ sau đăng nhập hoặc xác nhận email. */
export function safeInternalPath(value: string | null | undefined, fallback = "/account") {
  if (!value?.startsWith("/") || value.startsWith("//")) return fallback;

  try {
    const url = new URL(value, internalOrigin);
    if (url.origin !== internalOrigin) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
