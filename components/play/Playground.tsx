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
import { LEADS } from "@/lib/links";
import "./playground.css";

const DEMOS: Filled<{ slug: TourName; name: string; Play: ComponentType; hash?: string }> = [
  {
    slug: "cimba",
    name: "Find the cold mugs",
    Play: dynamic(() => again(() => import("@/components/demos/Mugs")), { ssr: false }),
  },
  {
    slug: "integrations",
    name: "Pick the right ad",
    Play: dynamic(() => again(() => import("@/components/demos/Hats")), { ssr: false }),
  },
  {
    slug: "ask-cimba-tests",
    name: "Weigh an answer",
    Play: dynamic(() => again(() => import("@/components/demos/Scales")), { ssr: false }),
  },
  {
    slug: "usage-insights",
    name: "Explain the bill",
    Play: dynamic(() => again(() => import("@/components/demos/Bills")), { ssr: false }),
  },
  {
    slug: "intentflow",
    name: "Tidy the photos",
    Play: dynamic(() => again(() => import("@/components/demos/Photos")), { ssr: false }),
  },
  {
    slug: "command-center",
    name: "Go home on Friday",
    Play: dynamic(() => again(() => import("@/components/demos/Friday")), { ssr: false }),
  },
  {
    slug: "distributed-encode",
    name: "Handle a rush of videos",
    Play: dynamic(() => again(() => import("@/components/demos/Goal")), { ssr: false }),
  },
  {
    slug: "ai-video-studio",
    name: "Survive a crash",
    Play: dynamic(() => again(() => import("@/components/demos/Night")), { ssr: false }),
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
    <div className="pg" ref={root}>
      <Choices className="pg-tabs" label="Choose a demo" names={DEMOS.map((d) => d.name)} at={at} onPick={setAt} />
      <div className="pg-stage">
        {near && (
          <Guided key={name} tour={hash ? "skills" : slug}>
            <Play />
          </Guided>
        )}
      </div>
      <Link href={`/projects/${slug}${hash}`} className="pg-more">
        {LEADS.project} <span aria-hidden="true">&rarr;</span>
      </Link>
    </div>
  );
}
