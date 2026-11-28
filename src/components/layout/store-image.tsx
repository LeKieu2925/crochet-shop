"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

export function StoreImage({ src, alt, ...props }: Omit<ImageProps, "src" | "onError"> & { src?: string | null }) {
  const [failedSource, setFailedSource] = useState<string>();
  const storage = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const isStorageImage = !!storage && src?.startsWith(`${storage}/storage/v1/object/public/`);

  if (!src || failedSource === src) {
    return <span className="media-placeholder" role="img" aria-label={`Chưa có hình ảnh cho ${alt}`}>
      <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="m3 17 5-5 4 4 3-3 6 6" /><circle cx="15.5" cy="8.5" r="1.5" />
      </svg>
      <span>Chưa có hình ảnh</span>
    </span>;
  }
  return <Image {...props} src={src} alt={alt} unoptimized={!src.startsWith("/") && !isStorageImage} onError={() => setFailedSource(src)} />;
}
