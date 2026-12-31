"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./play.css";

/** Two lookups side by side, slowed down so the difference can be seen */
export function Lookup() {
  const [run, setRun] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const go = () => {
    timers.current.forEach(clearTimeout);
    setDone([]);
    setRun(run + 1);
    timers.current = [["new", 550], ["old", 2100]].map(([id, ms]) => setTimeout(() => setDone((d) => [...d, id as string]), ms as number));
  };
  return (
    <div className="jb">
      {([["old", "Before", "210 ms", 2100], ["new", "After", "55 ms", 550]] as const).map(([id, name, value, ms]) => (
        <div key={id} className="jb-lane" data-done={done.includes(id) || undefined}>
          <span>{name}</span>
          <span className="jb-track"><i key={run} data-run={run > 0 || undefined} style={{ "--ms": `${ms}ms` } as CSSProperties} /></span>
          <b>{value}</b>
        </div>
      ))}
      <div className="jb-foot"><button type="button" onClick={go}>{run ? "Race again" : "Race them"}</button><span>Ten times slower than real life</span></div>
    </div>
  );
}

/** More waiting jobs, more workers */
export function Scale() {
  const [jobs, setJobs] = useState(6);
  const workers = Math.max(1, Math.min(5, Math.ceil(jobs / 4)));
  return (
    <div className="jb">
      <div className="jb-jobs" aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <i key={i} data-on={i < jobs || undefined} />)}</div>
      <div className="jb-workers" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => <span key={i} data-on={i < workers || undefined}><i /></span>)}
      </div>
      <label className="jb-foot">
        <input type="range" min={0} max={20} value={jobs} onChange={(e) => setJobs(Number(e.target.value))} aria-label="Videos waiting" />
        <output>{jobs} waiting, {workers} {workers === 1 ? "worker" : "workers"}</output>
      </label>
    </div>
  );
}

/** Checks as you type, and keeps what you typed */
export function Check() {
  const [value, setValue] = useState("");
  const digits = value.replace(/\D/g, "").length;
  const wrong = /[^\d\s+()-]/.test(value);
  const state = !value ? "idle" : wrong ? "bad" : digits < 10 ? "more" : digits > 13 ? "bad" : "good";
  const say = {
    idle: "It checks while you type, not after you press send.",
    bad: wrong ? "A phone number can only have digits." : "That is too many digits.",
    more: `${10 - digits} more ${10 - digits === 1 ? "digit" : "digits"} to go.`,
    good: "Looks right. Saved as you typed.",
  }[state];
  return (
    <div className="jb" data-state={state}>
      <input className="jb-input" inputMode="tel" autoComplete="off" maxLength={22} placeholder="Type a made-up phone number" value={value} onChange={(e) => setValue(e.target.value)} aria-label="Made-up phone number" aria-describedby="jb-say" />
      <p id="jb-say" className="jb-say" aria-live="polite">{say}</p>
    </div>
  );
}

/** Physics, where it started: pull the weight and let go */
export function Swing() {
  const [angle, setAngle] = useState(0.5);
  const state = useRef({ a: 0.5, v: 0, held: false });
  const svg = useRef<SVGSVGElement>(null);
  const frame = useRef(0);
  const run = () => {
    cancelAnimationFrame(frame.current);
    let last = performance.now();
    const tick = (t: number) => {
      const s = state.current, dt = Math.min(0.03, (t - last) / 1000);
      last = t;
      if (s.held) return;
      s.v += (-14 * Math.sin(s.a) - 0.22 * s.v) * dt;
      s.a += s.v * dt;
      setAngle(s.a);
      if (Math.abs(s.a) + Math.abs(s.v) > 0.01) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const pull = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.type === "pointerdown") { e.currentTarget.setPointerCapture(e.pointerId); state.current.held = true; }
    if (!state.current.held || !svg.current) return;
    const box = svg.current.getBoundingClientRect();
    const a = Math.atan2(e.clientX - box.left - box.width / 2, Math.max(8, e.clientY - box.top - 8));
    state.current.a = Math.max(-1.3, Math.min(1.3, a)); state.current.v = 0;
    setAngle(state.current.a);
  };
  const drop = () => { state.current.held = false; run(); };
  const push = () => { state.current.v += 2.6; run(); };
  const x = Math.sin(angle) * 118, y = 8 + Math.cos(angle) * 118;
  return (
    <div className="jb">
      <svg ref={svg} className="jb-swing" viewBox="-160 0 320 160" onPointerDown={pull} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop} aria-hidden="true">
        <path d="M-113 41A118 118 0 0 0 113 41" /><line x1="0" y1="8" x2={x} y2={y} /><circle cx={x} cy={y} r="14" />
      </svg>
      <div className="jb-foot"><button type="button" onClick={push}>Give it a push</button><span>Or pull the weight and let go</span></div>
    </div>
  );
}

const JOBS: Record<string, { title: string; Play: () => React.ReactNode }> = {
  "role:iit": { title: "I studied physics first", Play: Swing },
  "role:cimba": { title: "Finding a user, before and after", Play: Lookup },
  "role:ittiam": { title: "Add videos and watch the workers scale", Play: Scale },
  "role:onelot": { title: "Catching mistakes as people type", Play: Check },
};

export default function JobDemo({ id }: { id: string }) {
  const job = JOBS[id];
  if (!job) return null;
  return <figure className="jb-wrap"><figcaption>{job.title}</figcaption><job.Play /></figure>;
}
