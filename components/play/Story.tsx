"use client";

import { useRef, useState } from "react";
import { itemAt } from "@/lib/list";
import Choices from "@/components/ui/Choices";
import { useWhileInView } from "@/hooks/useInView";
import { useTimer } from "@/hooks/useTimer";
import { wantsCalm } from "@/lib/motion";
import type { StoryLine } from "@/lib/types";
import "./play.css";
import "./sentences.css";

const N = 24;
const NAMES = ["The problem", "The idea", "Now"];
/** Where each dot is in the three pictures: scattered, in line, in order */
const DOTS = Array.from({ length: N }, (_, i) => {
  // Whole numbers only, so the server and the browser always agree
  return [
    [30 + ((i * i * 73 + i * 151 + 29) % 341), 24 + ((i * i * i * 31 + i * 57 + 11) % 153)],
    [28 + i * 15, 100 + Math.round(Math.sin(i * 0.52) * 26)],
    [106 + (i % 6) * 38, 43 + Math.floor(i / 6) * 38],
  ] as const;
});

/** A project in three sentences. The dots make the same journey as the project. */
export default function Story({ lines }: { lines: StoryLine[] }) {
  const [at, setAt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const timer = useTimer();
  useWhileInView(
    root,
    () => {
      if (wantsCalm()) return;
      timer.start(2800, () => {
        if (!held.current) setAt((a) => Math.min(2, a + 1));
      });
      return timer.stop;
    },
    { threshold: 0.6 },
  );
  return (
    <div className="st" ref={root} data-at={at}>
      <svg viewBox="0 0 400 200" aria-hidden="true">
        {DOTS.map((spots, i) => {
          const [x, y] = itemAt(spots, at);
          return (
            <g key={i} style={{ transform: `translate(${x}px, ${y}px)`, transitionDelay: `${i * 14}ms` }}>
              <rect
                x="-13"
                y="-13"
                width="26"
                height="26"
                rx={at === 2 ? 8 : 13}
                style={{ transform: `scale(${at === 2 ? 1 : at === 1 ? 0.42 : 0.3 + ((i * 7) % 5) * 0.12})` }}
              />
              <path d="M-5 0.5L-1.5 4L5.5 -4" />
            </g>
          );
        })}
      </svg>
      <div>
        <Choices
          className="st-tabs"
          label="The story in three steps"
          names={NAMES}
          at={at}
          onPick={(i) => {
            held.current = true;
            setAt(i);
          }}
        />
        <p key={at} aria-live="polite">
          {lines[at]}
        </p>
      </div>
    </div>
  );
}
