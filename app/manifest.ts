import type { MetadataRoute } from "next";
import { nightBlue } from "@/lib/site";

/** What a phone shows when someone keeps the site on their home screen. The icons come from scripts/icons.mjs. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Debayan Biswas",
    short_name: "Debayan",
    description: "Backend engineer specialized in AI systems and integrations.",
    start_url: "/",
    display: "browser",
    background_color: nightBlue,
    theme_color: nightBlue,
    icons: [
      { src: "/icons/site-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/site-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/site-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
