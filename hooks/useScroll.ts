"use client";

import { useEffect, useEffectEvent } from "react";

/**
 * Calls `onMove` once at the start, and then whenever the page scrolls or the window changes size, as long as `on` is true.
 * The browser reports a scroll at most once per frame, so there is no need to wait for a frame.
 */
export function useScroll(onMove: () => void, on = true) {
  const move = useEffectEvent(onMove);
  useEffect(() => {
    if (!on) return;
    const onChange = () => move();
    onChange();
    window.addEventListener("scroll", onChange, { passive: true });
    window.addEventListener("resize", onChange);
    return () => {
      window.removeEventListener("scroll", onChange);
      window.removeEventListener("resize", onChange);
    };
  }, [on]);
}
