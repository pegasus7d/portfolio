"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";

// Loaded only in development, so production bundles never include the toolbar.
const Agentation =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("agentation").then((mod) => mod.Agentation), {
        ssr: false,
      })
    : null;

export function DevAnnotations() {
  // STEP 1 only: ?box=glass, chart or board shows one of the three directions. Goes when the owner has chosen.
  useEffect(() => { document.documentElement.dataset.box = new URLSearchParams(location.search).get("box") ?? "glass"; }, []);
  return Agentation ? <Agentation /> : null;
}
