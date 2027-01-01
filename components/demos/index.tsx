// needs the browser: it hands the demos to Guided as functions, and a function cannot travel from the server
"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import Guided, { GuidedFor } from "./Guided";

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
  return <GuidedFor slug={slug} demos={DEMOS} />;
}

/** The second demo on the AI Workspace page */
export function SkillsDemo() {
  return (
    <Guided tour="skills">
      <ClaudeSkills />
    </Guided>
  );
}
