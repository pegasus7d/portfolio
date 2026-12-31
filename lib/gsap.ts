"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export const DEFAULTS = {
  duration: 0.6,
  ease: "power3.out",
  stagger: 0.08,
} as const;

/**
 * Runs an entrance only when motion is allowed, and undoes it if that changes.
 * Checking here, before anything is hidden, means content can never be left invisible.
 */
export function whenMotionAllowed(scope: Element, build: () => void) {
  const mm = gsap.matchMedia(scope);
  mm.add("(prefers-reduced-motion: no-preference)", build);
  return () => mm.revert();
}

export { gsap, ScrollTrigger };
