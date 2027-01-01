"use client";

import { useState } from "react";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { useTimer } from "@/hooks/useTimer";
import "./demos.css";
import "./more.css";

const STAGES: Filled<string> = ["Script", "Shots", "Voice", "Captions", "Pictures", "Assemble", "Film"];
const EDITS = [
  { name: "Swap one picture", from: 4 },
  { name: "Retime a shot", from: 5 },
  { name: "Rewrite the script", from: 0 },
];

/** Change one thing, or pull the plug, and see how little has to be done again. */
export default function Rerun() {
  const [from, setFrom] = useState(7);
  const [now, setNow] = useState(7);
  const [crashed, setCrashed] = useState(false);
  const timer = useTimer();
  const run = (start: number) => {
    setCrashed(false);
    setNow(start);
    let n = start;
    timer.start(1000, () => {
      setNow(++n);
      if (n >= STAGES.length) timer.stop();
    });
  };
  const crash = () => {
    timer.stop();
    setCrashed(true);
  };
  const here = itemAt(STAGES, now).toLowerCase(),
    running = now < STAGES.length && !crashed;
  const say = crashed
    ? `The computer crashed during ${here}. Everything before it is safe.`
    : running
      ? "Working. Try pulling the plug."
      : from < 7
        ? from
          ? `Done. ${from} of 7 steps were reused.`
          : "Done. A new script changes everything after it."
        : "The film is finished. Now change something.";
  return (
    <div className="demo">
      <div className="demo-bar">
        <p className="demo-hint" aria-live="polite">
          {say}
        </p>
      </div>
      <ol className="rr">
        {STAGES.map((s, i) => {
          const state = i < from ? "kept" : i < now ? "done" : i === now ? (crashed ? "crash" : "run") : "wait";
          return (
            <li key={s} data-state={from === 7 ? "done" : state}>
              <b>{s}</b>
              <span>
                {from === 7
                  ? "Done"
                  : { kept: "Reused", done: "Done again", run: "Working…", crash: "Stopped", wait: "Waiting" }[state]}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="ck-ideas">
        {crashed ? (
          <button type="button" className="btn-primary" onClick={() => run(now)}>
            Carry on from {here}
          </button>
        ) : running ? (
          <button type="button" className="rr-crash" onClick={crash}>
            Pull the plug
          </button>
        ) : (
          EDITS.map((e) => (
            <button
              key={e.name}
              type="button"
              className="btn-secondary"
              onClick={() => {
                setFrom(e.from);
                run(e.from);
              }}
            >
              {e.name}
            </button>
          ))
        )}
      </div>
      <p className="demo-foot">The steps are the real ones. The speed is not: a real film takes longer.</p>
    </div>
  );
}
