// needs the browser: it hands the demos to Guided as functions, and a function cannot travel from the server
"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { again } from "@/components/ui/again";
import Guided, { GuidedFor } from "./Guided";

/** Each demo is its own download, so a project page only brings the one it shows. Their styles come with Guided. */
const DEMOS: Partial<Record<string, ComponentType>> = {
  cimba: dynamic(() => again(() => import("./Workspace"))),
  integrations: dynamic(() => again(() => import("./Switchboard"))),
  "ask-cimba-tests": dynamic(() => again(() => import("./Judge"))),
  "usage-insights": dynamic(() => again(() => import("./Week"))),
  intentflow: dynamic(() => again(() => import("./Compile"))),
  "command-center": dynamic(() => again(() => import("./Cockpit"))),
  "distributed-encode": dynamic(() => again(() => import("./Encode"))),
  "ai-video-studio": dynamic(() => again(() => import("./Rerun"))),
};
const ClaudeSkills = dynamic(() => again(() => import("./ClaudeSkills")));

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
