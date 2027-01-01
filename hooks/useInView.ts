"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { RefObject } from "react";

interface Where {
  /** How much of it must show: 0 is the first pixel, 1 is all of it */
  threshold?: number;
  /** Makes the screen bigger or smaller for this check: "600px 0px" starts early */
  rootMargin?: string;
  /** Only the first time. Leaving the screen then stops nothing. */
  once?: boolean;
}

/**
 * Starts something when an element comes into view. `start` may give back the way to stop it:
 * that runs when the element leaves the screen, or the page.
 */
export function useWhileInView(
  ref: RefObject<Element | null>,
  start: () => void | (() => void),
  { threshold = 0, rootMargin = "0px", once = false }: Where = {},
) {
  const begin = useEffectEvent(start);
  useEffect(() => {
    const el = ref.current;
    let stop: void | (() => void);
    const leave = () => {
      stop?.();
      stop = undefined;
    };
    const seen = new IntersectionObserver(
      (entries) => {
        // On a busy page several changes can arrive together
        for (const entry of entries) {
          leave();
          if (!entry.isIntersecting) continue;
          stop = begin();
          if (once) {
            seen.disconnect();
            return;
          }
        }
      },
      { threshold, rootMargin },
    );
    if (el) seen.observe(el);
    return () => {
      seen.disconnect();
      leave();
    };
  }, [ref, threshold, rootMargin, once]);
}

/** Is it in view? Stays true after the first time, unless `once` is false. Give it a `ref` to ask a second question about one element. */
export function useInView<T extends HTMLElement>({
  ref: given,
  once = true,
  ...where
}: Where & { ref?: RefObject<T | null> } = {}) {
  const own = useRef<T>(null),
    ref = given ?? own;
  const [inView, setInView] = useState(false);
  useWhileInView(
    ref,
    () => {
      setInView(true);
      return once ? undefined : () => setInView(false);
    },
    { ...where, once },
  );
  return { ref, inView };
}
