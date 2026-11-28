import type { NextConfig } from "next";

const storageUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const storage = storageUrl ? new URL(storageUrl) : null;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: storage ? [{
      protocol: storage.protocol === "https:" ? "https" : "http",
      hostname: storage.hostname,
      port: storage.port,
      pathname: "/storage/v1/object/public/**",
    }] : [],
  },
  experimental: {
    agentFeedback: true,
  },
};

export default nextConfig;
