"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { wantsCalm } from "@/lib/motion";
import { onTrip } from "@/components/journey/trip";
import { tell } from "@/components/world/orders";
import { useReading } from "@/components/world/useWorldMode";
import Choices from "@/components/ui/Choices";
import Safe from "@/components/ui/Safe";
import { isLight } from "@/lib/light";
import type { ProjectMeta } from "@/lib/types";
import Lit from "@/components/world/Lit";
import { useInView } from "@/hooks/useInView";
import { useTimer } from "@/hooks/useTimer";
import { useTurn } from "@/hooks/useTurn";
import "@/components/world/boxes.css";
import "@/components/world/scene.css";
import "./showcase.css";

const ProjectScene = dynamic(() => import("@/components/stageshow/ProjectScene"), { ssr: false });

/** The three to remember, each with the one result that says most */
const BEST = [
  { slug: "cimba", value: "38 s → 6 s", note: "to export a month of data, measured on my own computer" },
  { slug: "integrations", value: "1 question", note: "answered from several business apps at once" },
  { slug: "ai-video-studio", value: "Notes → film", note: "in seven steps, and a crash never means starting over" },
];
/** How long a project stays, in ms, and how long on the guided trip. showcase.css empties the tab in the same time. */
const STAY = 8000,
  HURRY = 4400;

/** Three projects, one at a time. They turn by themselves until someone picks one. `children` is the chapter's title. */
export default function Showcase({ projects, children }: { projects: ProjectMeta[]; children: ReactNode }) {
  const list = BEST.flatMap((b) => {
    const p = projects.find((q) => q.slug === b.slug);
    return p ? [{ ...p, ...b }] : [];
  });
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const reading = useReading();
  const timer = useTimer();
  const { ref: root, inView: near } = useInView<HTMLDivElement>({ rootMargin: "600px 0px" });
  const { inView: seen } = useInView({ ref: root, once: false, threshold: 0.4 });

  useEffect(() => {
    if (!seen || !playing || reading || wantsCalm()) return;
    // On the guided trip all three have to fit in the time we stay
    timer.once(onTrip() ? HURRY : STAY, () => setAt((n) => (n + 1) % list.length));
    return timer.stop;
  }, [seen, playing, reading, at, list.length, timer]);

  // Each project is a light at sea; the world behind the page sails to the one on show
  useEffect(() => {
    tell({ project: at });
  }, [at]);

  const turn = useTurn(at),
    film = list[turn.shown];
  return (
    <div
      className="sw"
      ref={root}
      style={{ "--stay": `${STAY}ms`, "--hurry": `${HURRY}ms` }}
      data-trip
      data-running={(seen && playing && !reading) || undefined}
    >
      <div className="scene">
        {children}
        <i data-view="" aria-hidden="true" />
      </div>
      <Choices
        className="sw-tabs"
        label="My three best projects"
        names={list.map((p) => p.title)}
        at={at}
        onPick={(i) => {
          setPlaying(false);
          setAt(i);
        }}
        draw={(title) => (
          <>
            <span>{title}</span>
            <i aria-hidden="true" />
          </>
        )}
        after={
          <button
            type="button"
            className="sw-pause"
            onClick={() => setPlaying(!playing)}
            aria-label={playing ? "Stop turning" : "Turn by itself"}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4 2.5v11l9.5-5.5z" />}
            </svg>
          </button>
        }
      />
      {/* Someone who reaches in with the keyboard is reading: the box must not change under them */}
      <article className="box" data-rest="" onFocus={() => setPlaying(false)}>
        <Lit fit={at} />
        <div className="sw-film box-one" aria-hidden="true" data-on="" data-leaving={turn.leaving || undefined}>
          {near &&
            film &&
            (film.slug === "ai-video-studio" ? (
              // The film itself says more than its steps
              <video
                src="/videos/lighthouse-loop.mp4"
                poster="/videos/lighthouse-loop.webp"
                autoPlay={!isLight()}
                preload={isLight() ? "none" : "auto"}
                muted
                loop
                playsInline
              />
            ) : (
              <Safe key={film.slug}>
                <ProjectScene slug={film.slug} />
              </Safe>
            ))}
        </div>
        {/* All three lie in the same place, so the box always has room for the longest and the page below never moves */}
        <div className="sw-all">
          {list.map((p, i) => (
            <div key={p.slug} className="sw-words box-each" data-on={i === at || undefined} inert={i !== at}>
              <h3>{p.title}</h3>
              <p>{p.why}</p>
              <p className="sw-result">
                <b>{p.value}</b>
                {p.note}
              </p>
              <Link href={`/projects/${p.slug}`} className="btn-primary self-start">
                Try it <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          ))}
        </div>
      </article>
    </div>
  );
}
