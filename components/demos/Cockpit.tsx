"use client";

import { useEffect, useState } from "react";
import type { Filled } from "@/lib/list";
import Track from "@/components/ui/Track";
import { useTimer } from "@/hooks/useTimer";
import "./demos.css";
import "./more.css";

interface Job {
  id: number;
  name: string;
  at: number;
  rate: number;
}
const IDEAS: Filled<string> = ["Fix the login redirect", "Write tests for search", "Update the setup guide"];
const CHECKS = ["Backend", "Screens", "Engine", "Docs"];

/** Start work, watch it and its cost, and decide what goes out. */
export default function Cockpit() {
  const [jobs, setJobs] = useState<Job[]>([{ id: 0, name: IDEAS[0], at: 12, rate: 0.9 }]);
  const [said, setSaid] = useState<Partial<Record<number, "sent" | "held">>>({});
  const busy = jobs.some((j) => j.at < 100);
  const timer = useTimer();
  useEffect(() => {
    if (!busy) return;
    timer.start(160, () =>
      setJobs((all) => all.map((j) => (j.at < 100 ? { ...j, at: Math.min(100, j.at + j.rate) } : j))),
    );
    return timer.stop;
  }, [busy, timer]);
  const cost = (j: Job) => (j.at / 100) * (0.18 + j.rate * 0.05);
  const total = jobs.reduce((sum, j) => sum + cost(j), 0);
  const left = IDEAS.filter((i) => !jobs.some((j) => j.name === i));
  return (
    <div className="demo">
      <div className="demo-bar">
        <p className="demo-hint">
          {jobs.length > 1
            ? "Nothing leaves this page until you say so."
            : "One AI worker is busy. Give another one something to do."}
        </p>
        <p className="demo-count">
          ${total.toFixed(2)} {busy ? "so far" : "in all"}
        </p>
      </div>
      <div className="ck-ideas">
        {left.map((name) => (
          <button
            key={name}
            type="button"
            className="btn-secondary"
            onClick={() => setJobs((all) => [...all, { id: Date.now(), name, at: 0, rate: 1.6 + all.length * 0.5 }])}
          >
            {name}
          </button>
        ))}
        {!left.length && !busy && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setJobs([]);
              setSaid({});
            }}
          >
            Clear the board
          </button>
        )}
      </div>
      <ul className="ck-jobs" aria-live="polite">
        {!jobs.length && <li className="ck-empty">No workers running.</li>}
        {jobs.map((j) => {
          const done = j.at >= 100;
          return (
            <li key={j.id}>
              <div className="ck-top">
                <b>{j.name}</b>
                <span>${cost(j).toFixed(2)}</span>
              </div>
              <Track at={j.at / 100} done={done} />
              <div className="ck-checks">
                {CHECKS.map((c, i) => (
                  <span key={c} data-ok={j.at > 62 + i * 10 || undefined}>
                    {c}
                  </span>
                ))}
              </div>
              {done && (
                <div className="ck-ask">
                  <p>
                    {said[j.id] === "sent"
                      ? "Sent. You approved it."
                      : said[j.id] === "held"
                        ? "Kept here. Nothing was sent."
                        : "Ready to open the pull request. Send it?"}
                  </p>
                  {!said[j.id] && (
                    <>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => setSaid({ ...said, [j.id]: "sent" })}
                      >
                        Send
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setSaid({ ...said, [j.id]: "held" })}
                      >
                        Not yet
                      </button>
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="demo-foot">Made-up tasks and costs. The real one runs Claude Code on your own computer.</p>
    </div>
  );
}
