"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { wantsCalm } from "@/lib/motion";
import { onTrip } from "@/components/journey/trip";
import { tell } from "@/components/world/orders";
import { useReading } from "@/components/world/useWorldMode";
import Safe from "@/components/ui/Safe";
import { isLight } from "@/lib/light";
import type { ProjectMeta } from "@/lib/types";
import Lit from "@/components/world/Lit";
import "@/components/world/boxes.css";
import { useTurn } from "@/hooks/useTurn";
import "@/components/world/scene.css";
import "./showcase.css";

const ProjectScene = dynamic(() => import("@/components/stageshow/ProjectScene"), { ssr: false });

/** The three to remember, each with the one result that says most */
const BEST = [
  { slug: "cimba", value: "38 s → 6 s", note: "to export a month of data, measured on my own computer" },
  { slug: "integrations", value: "1 question", note: "answered from several business apps at once" },
  { slug: "ai-video-studio", value: "Notes → film", note: "in seven steps, and a crash never means starting over" },
];
const STAY = 8000, HURRY = 4400;

/** Three projects, one at a time. They turn by themselves until someone picks one. `children` is the chapter's title. */
export default function Showcase({ projects, children }: { projects: ProjectMeta[]; children: ReactNode }) {
  const list = BEST.flatMap((b) => { const p = projects.find((q) => q.slug === b.slug); return p ? [{ ...p, ...b }] : []; });
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const reading = useReading();
  const [seen, setSeen] = useState(false);
  const [near, setNear] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const close = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: "600px 0px" });
    const sight = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 });
    close.observe(el); sight.observe(el);
    return () => { close.disconnect(); sight.disconnect(); };
  }, []);
  useEffect(() => {
    if (!seen || !playing || reading || wantsCalm()) return;
    // On the guided trip all three have to fit in the time we stay
    const timer = setTimeout(() => setAt((n) => (n + 1) % list.length), onTrip() ? HURRY : STAY);
    return () => clearTimeout(timer);
  }, [seen, playing, reading, at, list.length]);

  // Each project is a light at sea; the world behind the page sails to the one on show
  useEffect(() => { tell({ project: at }); }, [at]);

  const turn = useTurn(at), film = list[turn.shown];
  return (
    <div className="sw" ref={root} data-trip data-running={(seen && playing && !reading) || undefined}>
      <div className="scene">
      {children}
      <i data-view="" aria-hidden="true" />
      </div>
      <div className="sw-tabs" role="group" aria-label="My three best projects">
        {list.map((p, i) => <button key={p.slug} type="button" aria-pressed={i === at} onClick={() => { setPlaying(false); setAt(i); }}><span>{p.title}</span><i aria-hidden="true" /></button>)}
        <button type="button" className="sw-pause" onClick={() => setPlaying(!playing)} aria-label={playing ? "Stop turning" : "Turn by itself"}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">{playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4 2.5v11l9.5-5.5z" />}</svg>
        </button>
      </div>
      <article className="box" data-rest="">
        <Lit fit={at} />
        <div className="sw-film box-one" aria-hidden="true" data-on="" data-leaving={turn.leaving || undefined}>{near && (film.slug === "ai-video-studio"
          // The film itself says more than its steps
          ? <video src="/videos/lighthouse-loop.mp4" poster="/videos/lighthouse-loop.webp" autoPlay={!isLight()} preload={isLight() ? "none" : "auto"} muted loop playsInline />
          : <Safe key={film.slug}><ProjectScene slug={film.slug} /></Safe>)}</div>
        {/* All three lie in the same place, so the box always has room for the longest and the page below never moves */}
        <div className="sw-all">{list.map((p, i) => (
          <div key={p.slug} className="sw-words box-each" data-on={i === at || undefined} inert={i !== at}>
            <h3>{p.title}</h3>
            <p>{p.why}</p>
            <p className="sw-result"><b>{p.value}</b>{p.note}</p>
            <Link href={`/projects/${p.slug}`} className="btn-primary self-start">Try it <span aria-hidden="true">&rarr;</span></Link>
          </div>
        ))}</div>
      </article>
    </div>
  );
}
