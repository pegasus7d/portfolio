"use client";

import { useState } from "react";
import { useAuto } from "@/hooks/useAuto";
import { useTimer } from "@/hooks/useTimer";
import { FACTS } from "@/lib/facts";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import "./jobs.css";
import "./machines.css";

/** How many machines have work, step by step: a rush comes, and then it is over */
const RUSH: Filled<number> = [1, 3, 5, 5, 5, 2, 1, 0];
const STEP = 600,
  LAST = RUSH.length - 1;
const SAYS = { work: "busy", idle: "idle", ready: "ready", off: "" };

/** The same rush twice: five machines that are always on, and machines that are switched on only for work */
export default function Machines({ auto }: { auto: boolean }) {
  const [at, setAt] = useState(LAST);
  const timer = useTimer();
  const play = () => {
    setAt(0);
    let n = 0;
    timer.start(STEP, () => {
      setAt(++n);
      if (n === LAST) timer.stop();
    });
  };
  useAuto(auto, () => {
    play();
    return timer.stop;
  });
  const busy = itemAt(RUSH, at),
    // One stays on, ready for the next video
    on = Math.max(1, busy),
    wasted = FACTS.workers - busy;
  const rows = [
    {
      name: "Before: always five on",
      on: FACTS.workers,
      rest: "idle",
      say: wasted ? `${wasted} on for nothing` : "all busy",
    },
    { name: "Now: on only for work", on, rest: "ready", say: busy ? `${on} on, all busy` : "the rest are off" },
  ] as const;
  return (
    <div className="jb">
      {rows.map((row) => (
        <div key={row.name} className="mc" data-waste={(row.rest === "idle" && wasted > 0) || undefined}>
          <p>
            {row.name} <b>{row.say}</b>
          </p>
          <div aria-hidden="true">
            {Array.from({ length: FACTS.workers }, (_, i) => {
              const state = i < busy ? "work" : i < row.on ? row.rest : "off";
              return (
                <i key={i} data-state={state}>
                  {SAYS[state]}
                </i>
              );
            })}
          </div>
        </div>
      ))}
      <button type="button" className="btn-secondary self-start" onClick={play}>
        Send a rush of videos
      </button>
      <p className="jb-say">
        <b>{FACTS.idleLess}% less idle time</b> was measured. The picture shows the idea, not the exact share.
      </p>
    </div>
  );
}
