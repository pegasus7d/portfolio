"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Guided from "@/components/demos/Guided";
import type { TourName } from "@/components/demos/tours";
import "./play.css";

const DEMOS: { slug: TourName; name: string; Play: ReturnType<typeof dynamic>; hash?: string }[] = [
  { slug: "cimba", name: "Run a shop", Play: dynamic(() => import("@/components/demos/Workspace"), { ssr: false }) },
  { slug: "integrations", name: "Plug in apps", Play: dynamic(() => import("@/components/demos/Switchboard"), { ssr: false }) },
  { slug: "ask-cimba-tests", name: "Judge an AI", Play: dynamic(() => import("@/components/demos/Judge"), { ssr: false }) },
  { slug: "usage-insights", name: "Find the bad day", Play: dynamic(() => import("@/components/demos/Week"), { ssr: false }) },
  { slug: "intentflow", name: "Turn words into steps", Play: dynamic(() => import("@/components/demos/Compile"), { ssr: false }) },
  { slug: "command-center", name: "Manage AI helpers", Play: dynamic(() => import("@/components/demos/Cockpit"), { ssr: false }) },
  { slug: "distributed-encode", name: "Handle a rush of videos", Play: dynamic(() => import("@/components/demos/Encode"), { ssr: false }) },
  { slug: "ai-video-studio", name: "Survive a crash", Play: dynamic(() => import("@/components/demos/Rerun"), { ssr: false }) },
  { slug: "cimba", name: "Run my Claude skills", hash: "#skills", Play: dynamic(() => import("@/components/demos/ClaudeSkills"), { ssr: false }) },
];

/** Every demo, on the home page. Each one loads when it is needed. */
export default function Playground() {
  const [at, setAt] = useState(0);
  const [near, setNear] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      seen.disconnect();
    }, { rootMargin: "600px 0px" });
    if (root.current) seen.observe(root.current);
    return () => seen.disconnect();
  }, []);
  const { slug, name, Play, hash = "" } = DEMOS[at];
  return (
    <div className="pg mt-10" ref={root}>
      <div className="pg-tabs" role="group" aria-label="Choose a demo">
        {DEMOS.map((d, i) => <button key={d.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{d.name}</button>)}
      </div>
      <div className="pg-stage">{near && <Guided key={name} tour={hash ? "skills" : slug}><Play /></Guided>}</div>
      <Link href={`/projects/${slug}${hash}`} className="pg-more">How I built this <span aria-hidden="true">&rarr;</span></Link>
    </div>
  );
}
