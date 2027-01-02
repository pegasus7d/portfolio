"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import PlaySign from "@/components/ui/PlaySign";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useScroll } from "@/hooks/useScroll";
import { CHAPTERS, chapterHere, scrollToSectionId } from "@/lib/journey";
import { gently, scrollPageTo } from "@/lib/scroll";
import Lit from "@/components/world/Lit";
import CourseLine from "./CourseLine";
import { putTheBoat, takeTheRudder } from "./rudder";
import { startTrip, whereabouts } from "./trip";
import "@/components/world/boxes.css";
import "./guide.css";

/**
 * The boat that goes with you. It shows which question is being answered, and what comes next. It can be dragged along its course.
 * Asked to, it sails the whole way; any scroll, tap or key hands the page back at once. It never sets off by itself.
 */
export default function Guide() {
  const pathname = usePathname();
  const calm = useReducedMotion();
  const end = useRef<() => void>(undefined);
  const line = useRef<HTMLDivElement>(null);
  /** The chapter the reader is in */
  const [at, setAt] = useState(0);
  const [trip, setTrip] = useState(false);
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
    // The words change a little before the boat arrives: as soon as somebody reads the title of a chapter, they are in it
    const reads = CHAPTERS.findIndex(({ id }) => id === chapterHere()?.id);
    setAt(Math.max(Math.floor(along), reads));
    // imperative: the boat moves on every step of a scroll. React only hears of a new chapter.
    if (line.current) putTheBoat(line.current, along);
  }, home);
  useEffect(() => stop, [stop, pathname]);
  // Who takes the boat ends the trip
  useEffect(() => (home && line.current ? takeTheRudder(line.current, stop) : undefined), [home, stop]);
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
      data-start={(at === 0 && !trip) || undefined}
      data-end={!next || undefined}
      style={{ "--n": CHAPTERS.length }}
    >
      <Lit over />
      <CourseLine ref={line} at={at} />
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
