"use client";

import { useLayoutEffect, useRef } from "react";
import { DEFAULTS, gsap, whenMotionAllowed } from "@/lib/gsap";

/**
 * Brings the parts of a section in once, when the section comes on screen. The section itself stays visible and keeps
 * its room, so links to it land in the right place.
 *
 * It asks the browser what is on screen, not a remembered place on the page: the page gets shorter when the 3D world
 * gives up, and a section waiting for its old place stayed invisible.
 */
export function useEntrance<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    return whenMotionAllowed(el, () => {
      gsap.set(el.children, { y: 24, opacity: 0 });
      const near = new IntersectionObserver(
        ([entry]) => {
          if (!entry?.isIntersecting) return;
          near.disconnect();
          // A leftover transform would keep every section on its own layer
          gsap.to(el.children, {
            y: 0,
            opacity: 1,
            duration: DEFAULTS.duration,
            ease: DEFAULTS.ease,
            stagger: DEFAULTS.stagger,
            clearProps: "transform",
          });
        },
        { rootMargin: "0px 0px -10% 0px" },
      );
      near.observe(el);
      return () => near.disconnect();
    });
  }, []);
  return ref;
}
