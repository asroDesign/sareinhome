import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  // Keep metadata in the initial head for all crawlers and browsers.
  htmlLimitedBots: /.*/,
  distDir: process.env.NEXT_BUILD_DIR || ".next",
  turbopack: { root: process.cwd() },
  images: { remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }], formats: ["image/webp"] },
};
export default nextConfig;
