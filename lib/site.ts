import type { Metadata } from "next";
import { NAME } from "./address";

/**
 * Canonical origin for Open Graph, sitemap, robots, and JSON-LD.
 * On Vercel: defaults to the .vercel.app deployment URL.
 * When a custom domain is primary, set NEXT_PUBLIC_SITE_URL in project env (e.g. https://debayan.dev).
 */
export const siteFrom = (own = "") => own.trim().replace(/\/$/, "") || "https://debayan.vercel.app";

/** The address of the site, without a slash at the end */
export const siteUrl = siteFrom(process.env.NEXT_PUBLIC_SITE_URL);

/** The same, for places that want a URL and not a text */
export const siteUrlObject = new URL(siteUrl);

/** What I do, in one line: for search engines, and for a phone that keeps the site on its home screen */
export const oneLine = "Backend engineer specialized in AI systems and integrations.";

/** What a page says about itself, in the browser tab and when its link is shared. Without this a page is shared as the home page. */
export function shared({
  title,
  description,
  path,
  type,
}: {
  title: string;
  description: string;
  path: string;
  type: "article" | "website";
}): Metadata {
  const own = { title: `${title} | ${NAME}`, description };
  return {
    title,
    description,
    openGraph: { ...own, url: path, siteName: NAME, locale: "en_US", type, images: ["/opengraph-image"] },
    twitter: { ...own, card: "summary_large_image", images: ["/opengraph-image"] },
  };
}

/**
 * Colours of the page for the places that cannot read a style: the browser bar, the manifest and the shared picture.
 * They are --bg, --text-primary and --text-muted in app/globals.css, and a test compares them.
 */
export const nightBlue = "#070d19",
  wordsColour = "#f5f5f7",
  quietColour = "rgba(235, 235, 245, 0.6)";
