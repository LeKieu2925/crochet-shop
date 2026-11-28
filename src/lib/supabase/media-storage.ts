import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { tutorialVideoMaxMb } from "@/lib/tutorial-video";

export function getTutorialVideoUploadLimitMb() {
  const globalLimit = Number(process.env.SUPABASE_STORAGE_GLOBAL_LIMIT_MB ?? 50);
  return Number.isSafeInteger(globalLimit) && globalLimit > 0
    ? Math.min(globalLimit, tutorialVideoMaxMb)
    : 50;
}

export function createMediaStorageClient() {
  return createAdminClient({
    fetch: async (input, init) => {
      try {
        return await fetch(input, init);
      } catch (error) {
        const cause = error instanceof Error ? error.cause : null;
        const code = cause && typeof cause === "object" && "code" in cause ? cause.code : null;
        // Media callers only read settings, sign an upload, or write the same
        // validated bytes to a server-generated path.
        if (code !== "EAI_AGAIN" && code !== "UND_ERR_CONNECT_TIMEOUT" && code !== "ECONNREFUSED" &&
            code !== "UND_ERR_SOCKET" && code !== "ECONNRESET") throw error;
        return fetch(input, init);
      }
    },
  });
}

export function mediaStorageErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.name === "StorageUnknownError") {
    return "Máy chủ chưa kết nối được với Supabase Storage. Vui lòng thử tải lại tệp.";
  }
  return fallback;
}
