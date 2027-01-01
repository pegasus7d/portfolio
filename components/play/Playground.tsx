"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import type { ComponentType } from "react";
import { again } from "@/components/ui/again";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import Guided from "@/components/demos/Guided";
import Choices from "@/components/ui/Choices";
import { useInView } from "@/hooks/useInView";
import type { TourName } from "@/components/demos/tours";
import "./playground.css";

const DEMOS: Filled<{ slug: TourName; name: string; Play: ComponentType; hash?: string }> = [
  {
    slug: "cimba",
    name: "Run a shop",
    Play: dynamic(() => again(() => import("@/components/demos/Workspace")), { ssr: false }),
  },
  {
    slug: "integrations",
    name: "Plug in apps",
    Play: dynamic(() => again(() => import("@/components/demos/Switchboard")), { ssr: false }),
  },
  {
    slug: "ask-cimba-tests",
    name: "Judge an AI",
    Play: dynamic(() => again(() => import("@/components/demos/Judge")), { ssr: false }),
  },
  {
    slug: "usage-insights",
    name: "Find the bad day",
    Play: dynamic(() => again(() => import("@/components/demos/Week")), { ssr: false }),
  },
  {
    slug: "intentflow",
    name: "Turn words into steps",
    Play: dynamic(() => again(() => import("@/components/demos/Compile")), { ssr: false }),
  },
  {
    slug: "command-center",
    name: "Manage AI helpers",
    Play: dynamic(() => again(() => import("@/components/demos/Cockpit")), { ssr: false }),
  },
  {
    slug: "distributed-encode",
    name: "Handle a rush of videos",
    Play: dynamic(() => again(() => import("@/components/demos/Encode")), { ssr: false }),
  },
  {
    slug: "ai-video-studio",
    name: "Survive a crash",
    Play: dynamic(() => again(() => import("@/components/demos/Rerun")), { ssr: false }),
  },
  {
    slug: "cimba",
    name: "Run my Claude skills",
    hash: "#skills",
    Play: dynamic(() => again(() => import("@/components/demos/ClaudeSkills")), { ssr: false }),
  },
];

/** Every demo, on the home page. Each one loads when it is needed. */
export default function Playground() {
  const [at, setAt] = useState(0);
  const { ref: root, inView: near } = useInView<HTMLDivElement>({ rootMargin: "600px 0px" });
  const { slug, name, Play, hash = "" } = itemAt(DEMOS, at);
  return (
    <div className="pg mt-10" ref={root}>
      <Choices className="pg-tabs" label="Choose a demo" names={DEMOS.map((d) => d.name)} at={at} onPick={setAt} />
      <div className="pg-stage">
        {near && (
          <Guided key={name} tour={hash ? "skills" : slug}>
            <Play />
          </Guided>
        )}
      </div>
      <Link href={`/projects/${slug}${hash}`} className="pg-more">
        How I built this <span aria-hidden="true">&rarr;</span>
      </Link>
    </div>
  );
}
