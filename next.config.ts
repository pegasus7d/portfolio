import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
  },
  // Pictures, logos and films rarely change. Without this a returning visitor asks about every one again.
  // A replaced file with the same name can take a day to show, so give a new picture a new name.
  headers: async () => [
    {
      source: "/:folder(icons|logos|videos)/:file*",
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
    },
  ],
  experimental: {
    // Styles travel inside the page, so a slow phone does not make a round trip for each file
    inlineCss: true,
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
};

export default nextConfig;
