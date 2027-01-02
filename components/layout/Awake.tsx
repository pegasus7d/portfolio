"use client";

import { useEffect } from "react";
import { AWAKE } from "@/lib/early-press";

/** Says that React has the page. The last part of the layout, so that everything before it is ready. See lib/early-press.ts */
export default function Awake() {
  useEffect(() => {
    window.dispatchEvent(new Event(AWAKE));
  }, []);
  return null;
}
