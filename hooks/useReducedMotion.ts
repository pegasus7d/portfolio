"use client";

import { useSyncExternalStore } from "react";
import { CALM, wantsCalm } from "@/lib/motion";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(CALM);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** Follows the system setting live. The server can't know it, so it assumes motion is fine. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, wantsCalm, () => false);
}
