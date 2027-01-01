"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import PlaySign from "@/components/ui/PlaySign";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useScroll } from "@/hooks/useScroll";
import { CHAPTERS, scrollToSectionId } from "@/lib/journey";
import { gently, scrollPageTo } from "@/lib/scroll";
import Lit from "@/components/world/Lit";
import { FILLS, offerTrip, startTrip, whereabouts } from "./trip";
import "@/components/world/boxes.css";
import "./guide.css";

/**
 * The boat that goes with you. It shows which question is being answered, and what comes next.
 * It can also sail the whole way by itself; any scroll, tap or key hands the page back at once.
 */
export default function Guide() {
  const pathname = usePathname();
  const calm = useReducedMotion();
  const end = useRef<() => void>(undefined);
  const line = useRef<HTMLDivElement>(null);
  /** The chapter the reader is in */
  const [at, setAt] = useState(0);
  const [trip, setTrip] = useState(false);
  const [arming, setArming] = useState(false);
  const home = pathname === "/",
    next = CHAPTERS.at(at + 1);

  const stop = useCallback(() => end.current?.(), []);
  const go = useCallback(() => {
    end.current?.();
    setTrip(true);
    end.current = startTrip(() => {
      end.current = undefined;
      setTrip(false);
    });
  }, []);

  useScroll(() => {
    // Whole part: the chapter. Fraction: how far on to the next one.
    const along = Math.round(whereabouts() * 500) / 500;
    setAt(Math.floor(along));
    // imperative: the boat moves on every step of a scroll. React only hears of a new chapter.
    line.current?.style.setProperty("--at", `${along}`);
  }, home);
  useEffect(() => (home && !calm ? offerTrip(setArming, go) : undefined), [home, calm, go]);
  useEffect(() => stop, [stop, pathname]);
  // Less motion can also be asked for on the way
  useEffect(() => {
    if (calm) stop();
  }, [calm, stop]);

  if (!home) return null;
  return (
    <aside
      className="gu box"
      aria-label="Your guide through this page"
      data-trip-on={trip || undefined}
      data-arming={arming || undefined}
      data-start={(at === 0 && !trip) || undefined}
      data-end={!next || undefined}
      style={{ "--n": CHAPTERS.length, "--fills": `${FILLS}ms` }}
    >
      <Lit over />
      <div ref={line} className="gu-line" aria-hidden="true">
        <i className="gu-done" />
        {CHAPTERS.map((c, i) => (
          <i key={c.id} className="gu-stop" data-past={i <= at || undefined} style={{ "--i": i }} />
        ))}
        <span className="gu-boat">
          <svg width="32" height="24" viewBox="0 0 32 24">
            {/* by hand: the paint of a small boat */}
            <path d="M4 14h24l-4 7H8z" fill="#c9503f" />
            {/* by hand: the paint of a small boat */}
            <path d="M9 7h8v7H9z" fill="#f4ecdb" />
            <path d="M11 9h4v3h-4z" fill="var(--gold)" />
            {/* by hand: the paint of a small boat */}
            <path d="M20 3v11M20 4l6 8h-6z" stroke="#f4ecdb" strokeWidth="1.4" fill="#f4ecdb" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      {!calm && (
        <Button look="line" className="gu-trip" onClick={trip ? stop : go}>
          <PlaySign is={trip ? "stop" : "play"} />
          <span>
            {trip ? (
              "Stop"
            ) : at === 0 ? (
              <>
                Take the <em>one-minute </em>trip
              </>
            ) : (
              "Sail on for me"
            )}
          </span>
        </Button>
      )}
      {trip ? (
        <p key={at} aria-live="polite">
          {CHAPTERS.at(at)?.say}
        </p>
      ) : next ? (
        // own look: the right half of the bar, as wide as its question
        <Button look="own" className="gu-next" onClick={() => scrollToSectionId(next.id)}>
          <small>Next</small>
          <b key={next.id}>{next.question}</b>
          <span aria-hidden="true">&darr;</span>
        </Button>
      ) : (
        // own look: the right half of the bar, as wide as its question
        <Button look="own" className="gu-next" onClick={() => scrollPageTo(0, gently())}>
          <small>The end</small>
          <b>Back to the start</b>
          <span aria-hidden="true">&uarr;</span>
        </Button>
      )}
    </aside>
  );
}
