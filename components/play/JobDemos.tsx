"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { wantsCalm } from "@/lib/motion";
import "./play.css";

/** `auto` is true while this job is the one on show: the demo then plays by itself */
interface DemoProps { auto: boolean }

/** Starts something a moment after the demo comes on show */
function useAuto(auto: boolean, start: () => void | (() => void)) {
  const run = useEffectEvent(start);
  useEffect(() => {
    if (!auto) return;
    let stop: void | (() => void);
    const timer = setTimeout(() => { stop = run(); }, 700);
    return () => { clearTimeout(timer); stop?.(); };
  }, [auto]);
}

/** Seconds for one slow search, before and after: the p99 of 210 ms and 55 ms */
const BEFORE = 0.21, AFTER = 0.055, MOST = 100;
/** What a fifth of a second means once many people are waiting */
export function Lookup({ auto }: DemoProps) {
  const [searches, setSearches] = useState(1);
  const tour = useRef<ReturnType<typeof setInterval>>(undefined);
  useAuto(auto, () => {
    if (wantsCalm()) { setSearches(MOST); return; }
    let n = 1;
    tour.current = setInterval(() => {
      n = Math.min(MOST, n + 2);
      setSearches(n);
      if (n === MOST) clearInterval(tour.current);
    }, 60);
    return () => clearInterval(tour.current);
  });
  const saved = searches * (BEFORE - AFTER);
  return (
    <div className="jb">
      {([["old", "Before", BEFORE], ["new", "After", AFTER]] as const).map(([id, name, each]) => (
        <div key={id} className="jb-lane" data-done={id === "new" || undefined}>
          <span>{name}</span>
          <span className="jb-track"><i style={{ transform: `scaleX(${(searches * each) / (MOST * BEFORE)})` }} /></span>
          <b>{(searches * each).toFixed(1)} s</b>
        </div>
      ))}
      <label className="jb-foot">
        <input type="range" min={1} max={MOST} value={searches} onChange={(e) => { clearInterval(tour.current); setSearches(Number(e.target.value)); }} aria-label="Searches, one after another" />
        <output>{searches} {searches === 1 ? "search" : "searches"}, {saved.toFixed(1)} s less waiting</output>
      </label>
    </div>
  );
}

/** More waiting jobs, more workers */
export function Scale({ auto }: DemoProps) {
  const [jobs, setJobs] = useState(3);
  const tour = useRef<ReturnType<typeof setInterval>>(undefined);
  useAuto(auto, () => {
    // The line fills up, then empties
    let t = 0;
    tour.current = setInterval(() => {
      t++;
      setJobs(t <= 17 ? 3 + t : Math.min(20, 44 - t));
      if (t >= 44) clearInterval(tour.current);
    }, 100);
    return () => clearInterval(tour.current);
  });
  const workers = Math.max(1, Math.min(5, Math.ceil(jobs / 4)));
  return (
    <div className="jb">
      <div className="jb-jobs" aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <i key={i} data-on={i < jobs || undefined} />)}</div>
      <div className="jb-workers" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => <span key={i} data-on={i < workers || undefined}><i /></span>)}
      </div>
      <label className="jb-foot">
        <input type="range" min={0} max={20} value={jobs} onChange={(e) => { clearInterval(tour.current); setJobs(Number(e.target.value)); }} aria-label="Videos waiting" />
        <output>{jobs} waiting, {workers} {workers === 1 ? "worker" : "workers"}</output>
      </label>
    </div>
  );
}

/** Checks as you type, and keeps what you typed */
const TYPED = ["9", "98", "987", "9876", "9876x", "9876x", "9876x", "9876", "98765", "987650", "9876501", "98765012", "987650123", "9876501234"];
export function Check({ auto }: DemoProps) {
  const [value, setValue] = useState("");
  const typing = useRef<ReturnType<typeof setInterval>>(undefined);
  useAuto(auto, () => {
    // Types a made-up number, with one slip on the way
    let i = 0;
    typing.current = setInterval(() => {
      setValue(TYPED[i++]);
      if (i >= TYPED.length) clearInterval(typing.current);
    }, 260);
    return () => clearInterval(typing.current);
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
      <input className="jb-input" inputMode="tel" autoComplete="off" maxLength={22} placeholder="Type a made-up phone number" value={value} onFocus={() => clearInterval(typing.current)} onChange={(e) => setValue(e.target.value)} aria-label="Made-up phone number" aria-describedby="jb-say" />
      <p id="jb-say" className="jb-say" aria-live="polite">{say}</p>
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

/** A degree and two internships, on one line of time */
export function Years({ auto }: DemoProps) {
  const [at, setAt] = useState(END);
  const moving = useRef<ReturnType<typeof setInterval>>(undefined);
  useAuto(auto, () => {
    let m = 0;
    setAt(0);
    moving.current = setInterval(() => { setAt(++m); if (m >= END) clearInterval(moving.current); }, 95);
    return () => clearInterval(moving.current);
  });
  const month = `${MONTHS[(10 + at) % 12]} ${2021 + Math.floor((10 + at) / 12)}`;
  const doing = LIVES.filter((l) => at >= l.from && at <= l.to);
  const work = doing.find((l) => l.kind === "work"), study = doing.some((l) => l.kind === "study");
  const say = at >= END ? "Two internships during the degree, then a full-time job the month after it ended."
    : `${month}: ${work ? (study ? `studying, and working at ${work.name}` : `full time at ${work.name}`) : "studying physics"}.`;
  return (
    <div className="jb">
      <div className="yr" aria-hidden="true">
        {LIVES.map((l) => (
          <div key={l.name} data-kind={l.kind} data-now={doing.includes(l) || undefined}>
            <span>{l.name}</span>
            <p><i style={{ left: `${(l.from / (END + 1)) * 100}%`, width: `${((l.to - l.from + 1) / (END + 1)) * 100}%` }}><b style={{ transform: `scaleX(${Math.max(0, Math.min(1, (at - l.from + 1) / (l.to - l.from + 1)))})` }} /></i></p>
          </div>
        ))}
      </div>
      <label className="jb-foot yr-foot"><input type="range" min={0} max={END} value={at} onChange={(e) => { clearInterval(moving.current); setAt(Number(e.target.value)); }} aria-label="Month" aria-valuetext={say} /></label>
      <p className="jb-say">{say}</p>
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
  return <figure className="jb-wrap"><figcaption>{job.title}</figcaption><job.Play auto={auto} /></figure>;
}
