"use client";

import { useState } from "react";
import { useTimer } from "@/hooks/useTimer";
import { FACTS } from "@/lib/facts";
import "./jobs.css";
import "./move.css";

/** Parts that move over, one at a time. How many there were is not told anywhere, so this number is only for the picture. */
const PARTS = 6,
  STEP = 550;

/** Ten customers, each with a lamp that burns while their search works. The search under them moves to a new home, and no lamp goes out. */
export default function Move() {
  const [moved, setMoved] = useState(PARTS);
  const timer = useTimer();
  const play = () => {
    setMoved(0);
    let n = 0;
    timer.start(STEP, () => {
      setMoved(++n);
      if (n === PARTS) timer.stop();
    });
  };
  const home = (name: string, count: number) => (
    <div data-full={count === PARTS || undefined}>
      {name}
      <p>
        {Array.from({ length: PARTS }, (_, i) => (
          <i key={i} data-here={i < count || undefined} />
        ))}
      </p>
    </div>
  );
  return (
    <div className="jb">
      <div aria-hidden="true">
        <p className="mv-lamps">
          {Array.from({ length: FACTS.customers }, (_, i) => (
            <i key={i} />
          ))}
        </p>
        <div className="mv-homes">
          {home("Old search", PARTS - moved)}
          {home("New search", moved)}
        </div>
      </div>
      <button type="button" className="btn-secondary self-start" onClick={play}>
        Move them over
      </button>
      <p className="jb-say" aria-live="polite">
        <b>{moved === PARTS ? "All moved" : "Moving"}, and no lamp goes out.</b> Each lamp is a customer whose search
        works.
      </p>
    </div>
  );
}
