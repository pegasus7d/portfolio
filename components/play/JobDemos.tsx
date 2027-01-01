"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { FACTS } from "@/lib/facts";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { share } from "@/lib/smooth";
import Track from "@/components/ui/Track";
import { useTimer } from "@/hooks/useTimer";
import "./jobs.css";

/** `auto` is true while this job is the one on show: the demo then plays by itself. Never for someone who wants less motion, see Voyage.tsx. */
interface DemoProps {
  auto: boolean;
}

/** Starts something a moment after the demo comes on show */
function useAuto(auto: boolean, start: () => void | (() => void)) {
  const run = useEffectEvent(start);
  const timer = useTimer();
  useEffect(() => {
    if (!auto) return;
    let stop: void | (() => void);
    timer.once(700, () => {
      stop = run();
    });
    return () => {
      timer.stop();
      stop?.();
    };
  }, [auto, timer]);
}

/** Milliseconds for one slow search, before and after: the p99 in the resume */
const BEFORE = FACTS.lookupBefore,
  AFTER = FACTS.lookupAfter,
  MOST = 100;
/** What a fifth of a second means once many people are waiting */
function Lookup({ auto }: DemoProps) {
  const [searches, setSearches] = useState(1);
  const timer = useTimer();
  useAuto(auto, () => {
    let n = 1;
    timer.start(60, () => {
      n = Math.min(MOST, n + 2);
      setSearches(n);
      if (n === MOST) timer.stop();
    });
    return timer.stop;
  });
  // Below a second in ms, then in seconds. What is saved is counted from the two numbers on show, so it always adds up.
  const short = searches * BEFORE < 1000,
    shown = (ms: number) => (short ? ms : Math.round(ms / 10) * 10);
  const say = (ms: number) => (short ? `${ms} ms` : `${(ms / 1000).toFixed(2)} s`);
  const before = shown(searches * BEFORE),
    after = shown(searches * AFTER);
  return (
    <div className="jb">
      {(
        [
          ["old", "Before", before],
          ["new", "After", after],
        ] as const
      ).map(([id, name, all]) => (
        <div key={id} className="jb-lane" data-done={id === "new" || undefined}>
          <span>{name}</span>
          <Track at={all / (MOST * BEFORE)} />
          <b>{say(all)}</b>
        </div>
      ))}
      <label className="jb-foot">
        <input
          type="range"
          min={1}
          max={MOST}
          value={searches}
          onChange={(e) => {
            timer.stop();
            setSearches(Number(e.target.value));
          }}
          aria-label="Searches, one after another"
        />
        <output>
          {searches} {searches === 1 ? "search" : "searches"}, {say(before - after)} less waiting
        </output>
      </label>
    </div>
  );
}

/** More waiting jobs, more workers */
function Scale({ auto }: DemoProps) {
  const [jobs, setJobs] = useState(3);
  const timer = useTimer();
  useAuto(auto, () => {
    // The line fills up, then empties
    let t = 0;
    timer.start(100, () => {
      t++;
      setJobs(t <= 17 ? 3 + t : Math.min(20, 44 - t));
      if (t >= 44) timer.stop();
    });
    return timer.stop;
  });
  const workers = Math.max(1, Math.min(FACTS.workers, Math.ceil(jobs / 4)));
  return (
    <div className="jb">
      <div className="jb-jobs" aria-hidden="true">
        {Array.from({ length: 20 }, (_, i) => (
          <i key={i} data-on={i < jobs || undefined} />
        ))}
      </div>
      <div className="jb-workers" aria-hidden="true">
        {Array.from({ length: FACTS.workers }, (_, i) => (
          <span key={i} data-on={i < workers || undefined}>
            <i />
          </span>
        ))}
      </div>
      <label className="jb-foot">
        <input
          type="range"
          min={0}
          max={20}
          value={jobs}
          onChange={(e) => {
            timer.stop();
            setJobs(Number(e.target.value));
          }}
          aria-label="Videos waiting"
        />
        <output>
          {jobs} waiting, {workers} {workers === 1 ? "worker" : "workers"}
        </output>
      </label>
    </div>
  );
}

/** Checks as you type, and keeps what you typed */
const TYPED: Filled<string> = [
  "9",
  "98",
  "987",
  "9876",
  "9876x",
  "9876x",
  "9876x",
  "9876",
  "98765",
  "987650",
  "9876501",
  "98765012",
  "987650123",
  "9876501234",
];
function Check({ auto }: DemoProps) {
  const [value, setValue] = useState("");
  const timer = useTimer();
  useAuto(auto, () => {
    // Types a made-up number, with one slip on the way
    let i = 0;
    timer.start(260, () => {
      setValue(itemAt(TYPED, i++));
      if (i >= TYPED.length) timer.stop();
    });
    return timer.stop;
  });
  const digits = value.replace(/\D/g, "").length;
  const wrong = /[^\d\s+()-]/.test(value);
  const state = !value ? "idle" : wrong ? "bad" : digits < 10 ? "more" : digits > 13 ? "bad" : "good";
  const say = {
    idle: "It checks while you type, not after you press send.",
    bad: wrong ? "A phone number can only have digits." : "That is too many digits.",
    more: `${10 - digits} more ${10 - digits === 1 ? "digit" : "digits"} to go.`,
    good: "Looks right. Mistakes are caught before the form is sent.",
  }[state];
  return (
    <div className="jb" data-state={state}>
      <input
        className="jb-input"
        inputMode="tel"
        autoComplete="off"
        maxLength={22}
        placeholder="Type a made-up phone number"
        value={value}
        onFocus={timer.stop}
        onChange={(e) => setValue(e.target.value)}
        aria-label="Made-up phone number"
        aria-describedby="jb-say"
      />
      <p id="jb-say" className="jb-say" aria-live="polite">
        {say}
      </p>
    </div>
  );
}

/** Months since Nov 2021, first and last */
const LIVES = [
  { name: "Degree", from: 0, to: 41, kind: "study" },
  { name: "OneLot", from: 25, to: 29, kind: "work" },
  { name: "Ittiam", from: 31, to: 32, kind: "work" },
  { name: "Cimba.ai", from: 42, to: 44, kind: "work" },
];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const END = 44;
const ALL = "Two internships during the degree, then a full-time job the month after it ended.";

/** A degree and two internships, on one line of time */
function Years({ auto }: DemoProps) {
  const [at, setAt] = useState(END);
  const timer = useTimer();
  useAuto(auto, () => {
    let m = 0;
    setAt(0);
    timer.start(95, () => {
      setAt(++m);
      if (m >= END) timer.stop();
    });
    return timer.stop;
  });
  const month = `${MONTHS[(10 + at) % 12]} ${2021 + Math.floor((10 + at) / 12)}`;
  const doing = LIVES.filter((l) => at >= l.from && at <= l.to);
  const work = doing.find((l) => l.kind === "work"),
    study = doing.some((l) => l.kind === "study");
  const say =
    at >= END
      ? ALL
      : `${month}: ${work ? (study ? `studying, and working at ${work.name}` : `full time at ${work.name}`) : "studying physics"}.`;
  return (
    <div className="jb">
      <div className="yr" aria-hidden="true">
        {LIVES.map((l) => (
          <div key={l.name} data-kind={l.kind} data-now={doing.includes(l) || undefined}>
            <span>{l.name}</span>
            <p>
              <i
                style={{ left: `${(l.from / (END + 1)) * 100}%`, width: `${((l.to - l.from + 1) / (END + 1)) * 100}%` }}
              >
                <b style={{ transform: `scaleX(${share((at - l.from + 1) / (l.to - l.from + 1))})` }} />
              </i>
            </p>
          </div>
        ))}
      </div>
      <label className="jb-foot yr-foot">
        <input
          type="range"
          min={0}
          max={END}
          value={at}
          onChange={(e) => {
            timer.stop();
            setAt(Number(e.target.value));
          }}
          aria-label="Month"
          aria-valuetext={say}
        />
      </label>
      {/* The sentence it ends on is the longest. Its room is kept all the time, or the page below would go up and down while it plays */}
      <p className="jb-say" data-room={ALL}>
        <span>{say}</span>
      </p>
    </div>
  );
}

const JOBS: Partial<Record<string, { title: string; Play: (p: DemoProps) => React.ReactNode }>> = {
  "role:iit": { title: "Studying and working at the same time", Play: Years },
  "role:cimba": { title: "Drag to add slow searches, one after another", Play: Lookup },
  "role:ittiam": { title: "More videos switch on more machines. Fewer switch them off", Play: Scale },
  "role:onelot": { title: "The sign-up form catches mistakes as people type", Play: Check },
};

export default function JobDemo({ id, auto }: { id: string; auto: boolean }) {
  const job = JOBS[id];
  if (!job) return null;
  return (
    <figure className="jb-wrap">
      <figcaption>{job.title}</figcaption>
      <job.Play auto={auto} />
    </figure>
  );
}
