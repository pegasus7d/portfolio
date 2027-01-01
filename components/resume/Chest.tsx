"use client";

import { useWorldMode } from "@/components/world/useWorldMode";
import ResumeLink from "./ResumeLink";
import "./chest.css";

/**
 * The way to open the chest in the world: a link over the chest, with a sign under it. The world moves it along
 * (components/lighthouse/lantern.ts). Without the world there is no chest, and the menu has the same resume.
 */
export default function Chest() {
  return useWorldMode() === "afloat" ? (
    <ResumeLink chest className="chest">
      <span>Open my resume</span>
    </ResumeLink>
  ) : null;
}
