"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** The width of an element, also after it changes. It is 0 until it has been measured. */
export function useWidth() {
  const [width, setWidth] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const sizes = new ResizeObserver(() => setWidth(el?.clientWidth ?? 0));
    if (el) sizes.observe(el);
    return () => sizes.disconnect();
  }, []);
  return [ref, width] as const;
}
