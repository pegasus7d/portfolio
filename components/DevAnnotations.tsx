"use client";

import dynamic from "next/dynamic";

// Loaded only in development, so production bundles never include the toolbar.
const Agentation =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("agentation").then((mod) => mod.Agentation), {
        ssr: false,
      })
    : null;

export function DevAnnotations() {
  return Agentation ? <Agentation /> : null;
}
