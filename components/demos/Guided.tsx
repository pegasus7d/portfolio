"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import Button from "@/components/ui/Button";
import Safe from "@/components/ui/Safe";
import { MacPointer } from "@/components/stageshow/kit/pointer";
import { useWhileInView } from "@/hooks/useInView";
import { playTour, showEnd } from "./player";
import { isTour, TOURS } from "./tours";
import type { TourName } from "./tours";
// Both files, for every demo. A demo is loaded from the home page and from its project page, and the bundler
// keeps one loader for the two. If only one of the pages had these styles, the other would show the demo without them.
import "./demos.css";
import "./more.css";

/**
 * Wraps any demo with "Play it for me". A hand presses the real buttons, one sentence
 * explains each step, and the last line says what it means in real life.
 */
export default function Guided({ tour, children }: { tour: TourName; children: ReactNode }) {
  const plan = TOURS[tour],
    { moments, meaning } = plan;
  const root = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLSpanElement>(null);
  const going = useRef<AbortController>(undefined);
  const [run, setRun] = useState(0);
  const [at, setAt] = useState<number | "end" | null>(null);
  const playing = typeof at === "number";

  const stop = () => {
    going.current?.abort();
    setAt((now) => (now === "end" ? now : null));
  };
  // Leaving the page or scrolling the demo away ends the run, and then the caption gives its place back
  useWhileInView(root, () => () => {
    stop();
    setAt(null);
  });

  useEffect(() => {
    if (at === "end" && root.current) void showEnd(root.current, plan);
  }, [at, plan]);

  const play = async () => {
    going.current?.abort();
    const mine = new AbortController();
    going.current = mine;
    setRun((n) => n + 1);
    setAt(0);
    const done =
      root.current &&
      hand.current &&
      (await playTour({ root: root.current, hand: hand.current, tour: plan, onMoment: setAt, signal: mine.signal }));
    if (!mine.signal.aborted && !done) setAt(null);
  };

  return (
    <div
      className="gd"
      ref={root}
      onClickCapture={(e) => {
        // Whoever goes on by hand, with a finger or a key, needs the picture and not the last caption
        if (at === "end" && !(e.target instanceof Element && e.target.closest(".gd-bar"))) setAt(null);
      }}
      onPointerDownCapture={(e) => {
        if (playing && !(e.target instanceof Element && e.target.closest(".gd-bar"))) stop();
      }}
    >
      <div className="gd-bar" data-on={at !== null || undefined} data-playing={playing || undefined}>
        <p aria-live="polite" data-end={at === "end" || undefined}>
          <span key={String(at)}>
            {at === null ? (
              "Try it yourself, or just watch."
            ) : at === "end" ? (
              <>
                <b>What this means</b>
                {meaning}
              </>
            ) : (
              moments[at]?.say
            )}
          </span>
        </p>
        <Button
          look="own"
          className="gd-play"
          onClick={playing ? stop : () => void play()}
          aria-label={playing ? "Stop" : undefined}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            {playing ? <path d="M3.5 3.5h9v9h-9z" /> : <path d="M4 2.5v11l9.5-5.5z" />}
          </svg>
          {playing ? "Stop" : at === "end" ? "Play again" : "Play it for me"}
        </Button>
        {playing && (
          <i className="gd-steps" aria-hidden="true" style={{ transform: `scaleX(${(at + 1) / moments.length})` }} />
        )}
      </div>
      <span ref={hand} className="gd-hand" data-on={playing || undefined} aria-hidden="true">
        <MacPointer />
      </span>
      {/* A new key puts the demo back to its beginning before each run */}
      <Safe key={run} room={`demo-${tour}`} say="This demo stopped working">
        {children}
      </Safe>
    </div>
  );
}

/** The demo that belongs to a page, with its "Play it for me". Nothing when the page has none. */
export function GuidedFor({ slug, demos }: { slug: string; demos: Partial<Record<string, ComponentType>> }) {
  const Play = demos[slug];
  return Play && isTour(slug) ? (
    <Guided tour={slug}>
      <Play />
    </Guided>
  ) : null;
}
