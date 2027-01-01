"use client";

import { useLayoutEffect, useRef } from "react";
import { enter } from "@/lib/entrance";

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
    return enter(el);
  }, []);
  return ref;
}
