import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  // Keep metadata in the initial head for all crawlers and browsers.
  htmlLimitedBots: /.*/,
  distDir: process.env.NEXT_BUILD_DIR || ".next",
  turbopack: { root: process.cwd() },
  images: { remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }], formats: ["image/webp"] },
  // Tree-shake heavy barrel packages instead of bundling whole libraries.
  experimental: {
    optimizePackageImports: ["recharts", "@iconify/react"],
  },
  // Baseline security headers for every response.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
};
export default nextConfig;
