import { DetailedError, Upload } from "tus-js-client";

type SignedVideoUpload = {
  path: string;
  token: string;
  url: string;
  endpoint: string;
};

export async function uploadTutorialVideo(file: File, contentType: string, onProgress: (percent: number) => void) {
  const response = await fetch("/api/admin/tutorial-videos/upload-url", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ size: file.size, contentType }),
  }).catch(() => {
    throw new Error("Không kết nối được với trang quản trị để chuẩn bị tải video. Vui lòng thử lại.");
  });
  const signed = await response.json().catch(() => ({})) as Partial<SignedVideoUpload> & { error?: string };
  if (!response.ok || !signed.path || !signed.token || !signed.url || !signed.endpoint) {
    throw new Error(signed.error ?? "Không tạo được phiên tải video. Hãy tải lại trang và kiểm tra phiên đăng nhập quản trị.");
  }

  const { path, token, url, endpoint } = signed;
  await new Promise<void>((resolve, reject) => {
    const upload = new Upload(file, {
      endpoint,
      headers: { "x-signature": token },
      metadata: { bucketName: "tutorial-videos", objectName: path, contentType },
      chunkSize: 6 * 1024 * 1024,
      retryDelays: [0, 1000, 3000, 5000],
      storeFingerprintForResuming: false,
      onProgress: (sent, total) => onProgress(Math.floor(100 * sent / total)),
      onSuccess: () => resolve(),
      onError: (error) => {
        const status = error instanceof DetailedError ? error.originalResponse?.getStatus() : undefined;
        const body = error instanceof DetailedError ? error.originalResponse?.getBody() : undefined;
        if (status === 413 || /exceeded the maximum allowed size|entity too large/i.test(body ?? "")) {
          reject(new Error("Video vượt giới hạn dung lượng của Supabase Storage. Hãy thử tệp nhỏ hơn hoặc kiểm tra Global file size limit trong Supabase → Storage → Settings."));
          return;
        }
        reject(new Error(status
          ? `Supabase Storage từ chối tải video (HTTP ${status}). Vui lòng thử lại.`
          : "Kết nối tới Supabase Storage bị gián đoạn khi tải video. Vui lòng kiểm tra mạng và thử lại."));
      },
    });
    upload.start();
  });

  return { path, url };
}
