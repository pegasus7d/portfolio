import type { Metadata } from "next";

/**
 * Canonical origin for Open Graph, sitemap, robots, and JSON-LD.
 * On Vercel: defaults to the .vercel.app deployment URL.
 * When a custom domain is primary, set NEXT_PUBLIC_SITE_URL in project env (e.g. https://debayan.dev).
 */
function normalizeSiteUrl(raw: string): string {
  return raw.replace(/\/$/, "");
}

/** The address of the site, without a slash at the end */
export const siteUrl: string = (() => {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (fromEnv) return normalizeSiteUrl(fromEnv);
  return "https://debayan.vercel.app";
})();

/** The same, for places that want a URL and not a text */
export const siteUrlObject = new URL(siteUrl);

/** What a page says about itself, in the browser tab and when its link is shared. Without this a page is shared as the home page. */
export function shared({ title, description, path, type }: { title: string; description: string; path: string; type: "article" | "website" }): Metadata {
  const own = { title: `${title} | Debayan Biswas`, description };
  return {
    title,
    description,
    openGraph: { ...own, url: path, siteName: "Debayan Biswas", locale: "en_US", type, images: ["/opengraph-image"] },
    twitter: { ...own, card: "summary_large_image", images: ["/opengraph-image"] },
  };
}

/** --bg from app/globals.css, for the places that cannot read a style: the browser bar and the manifest */
export const nightBlue = "#070d19";
