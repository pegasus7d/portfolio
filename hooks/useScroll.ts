"use client";

import { useEffect, useEffectEvent } from "react";

/**
 * Calls `onMove` once at the start, and then whenever the page scrolls or the window changes size.
 * The browser reports a scroll at most once per frame, so there is no need to wait for a frame.
 */
export function useScroll(onMove: () => void) {
  const move = useEffectEvent(onMove);
  useEffect(() => {
    const onChange = () => move();
    onChange();
    window.addEventListener("scroll", onChange, { passive: true });
    window.addEventListener("resize", onChange);
    return () => {
      window.removeEventListener("scroll", onChange);
      window.removeEventListener("resize", onChange);
    };
  }, []);
}
