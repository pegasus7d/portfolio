"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import Guided from "./Guided";
import { isTour } from "./tours";

/** Each demo is its own download, so a project page only brings the one it shows. Their styles come with Guided. */
const DEMOS: Partial<Record<string, ComponentType>> = {
  cimba: dynamic(() => import("./Workspace")),
  integrations: dynamic(() => import("./Switchboard")),
  "ask-cimba-tests": dynamic(() => import("./Judge")),
  "usage-insights": dynamic(() => import("./Week")),
  intentflow: dynamic(() => import("./Compile")),
  "command-center": dynamic(() => import("./Cockpit")),
  "distributed-encode": dynamic(() => import("./Encode")),
  "ai-video-studio": dynamic(() => import("./Rerun")),
};
const ClaudeSkills = dynamic(() => import("./ClaudeSkills"));

/** Something the visitor can use, for the projects that have one */
export default function Demo({ slug }: { slug: string }) {
  const Play = DEMOS[slug];
  return Play && isTour(slug) ? <Guided tour={slug}><Play /></Guided> : null;
}

/** The second demo on the AI Workspace page */
export function SkillsDemo() {
  return <Guided tour="skills"><ClaudeSkills /></Guided>;
}
