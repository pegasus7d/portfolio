"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  // To measure the page GSAP scrolls to its top and back, and that ends a glide on its way to a #place. It waits for a glide
  // after a resize, but not when the page has loaded. So it is asked here instead, and `true` means: once the scrolling is over.
  ScrollTrigger.config({ autoRefreshEvents: "visibilitychange,resize" });
  window.addEventListener("load", () => ScrollTrigger.refresh(true), { once: true });
}

/**
 * For a scene with many steps, like FilmStory.tsx. It is 43 KB, so nothing that every page needs may import it.
 * Runs the scene only when motion is allowed, and undoes it if that changes.
 * Checking here, before anything is hidden, means content can never be left invisible.
 */
export function whenMotionAllowed(scope: Element, build: () => (() => void) | void) {
  const mm = gsap.matchMedia(scope);
  mm.add("(prefers-reduced-motion: no-preference)", build);
  return () => mm.revert();
}

export { gsap };
