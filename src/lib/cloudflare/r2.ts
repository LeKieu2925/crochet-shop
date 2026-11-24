import "server-only";

import { S3Client } from "@aws-sdk/client-s3";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function getR2Config() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucketName = process.env.R2_BUCKET_NAME;
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.replace(/\/+$/, "");

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !publicBaseUrl) {
    throw new Error("Cloudflare R2 server configuration is incomplete.");
  }

  const publicUrl = new URL(publicBaseUrl);
  if (!(["https:", "http:"].includes(publicUrl.protocol)) || publicUrl.username || publicUrl.password || publicUrl.search || publicUrl.hash) {
    throw new Error("Cloudflare R2 public base URL is invalid.");
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicBaseUrl,
  };
}

let client: S3Client | undefined;

export function getR2Client() {
  if (client) return client;
  const config = getR2Config();
  client = new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  return client;
}

export function getR2PublicUrl(key: string) {
  const { publicBaseUrl } = getR2Config();
  return `${publicBaseUrl}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export const r2UploadLimits = {
  maxImageBytes: MAX_IMAGE_BYTES,
  acceptedTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"] as const,
};
