import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  transpilePackages: ["@revtrail/db"],
  serverExternalPackages: ["postgres"],
};

export default nextConfig;
