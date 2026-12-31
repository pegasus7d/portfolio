"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./play.css";

const DEMOS = [
  { slug: "cimba", name: "Run a shop", Play: dynamic(() => import("@/components/demos/Workspace"), { ssr: false }) },
  { slug: "integrations", name: "Plug in apps", Play: dynamic(() => import("@/components/demos/Switchboard"), { ssr: false }) },
  { slug: "ask-cimba-tests", name: "Judge an AI", Play: dynamic(() => import("@/components/demos/Judge"), { ssr: false }) },
  { slug: "usage-insights", name: "Find the bad day", Play: dynamic(() => import("@/components/demos/Week"), { ssr: false }) },
  { slug: "intentflow", name: "Compile a sentence", Play: dynamic(() => import("@/components/demos/Compile"), { ssr: false }) },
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
  const { slug, Play } = DEMOS[at];
  return (
    <div className="pg mt-10" ref={root}>
      <div className="pg-tabs" role="group" aria-label="Choose a demo">
        {DEMOS.map((d, i) => <button key={d.slug} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>{d.name}</button>)}
      </div>
      <div className="pg-stage">{near && <Play key={slug} />}</div>
      <Link href={`/projects/${slug}`} className="pg-more">How I built this <span aria-hidden="true">&rarr;</span></Link>
    </div>
  );
}
