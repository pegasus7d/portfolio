"use client";

import { useState } from "react";
import "./demos.css";
import "./more.css";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const PER_DAY = 12;
const N = DAYS.length * PER_DAY;
const BAD = 3 * PER_DAY + 7; // Thursday, 2 pm

const wiggle = (i: number, k: number) =>
  Math.sin(i * k) * 0.5 + Math.sin(i * k * 2.7 + 1) * 0.3 + Math.sin(i * k * 5.1) * 0.2;
const DATA = Array.from({ length: N }, (_, i) => {
  const hour = (i % PER_DAY) * 2;
  const busy = Math.exp(-(((hour - 13) / 4.6) ** 2)) * (i >= 5 * PER_DAY ? 0.3 : 1);
  const hit = Math.exp(-(((i - BAD) / 1.5) ** 2));
  return {
    speed: 7.4 + busy * 2.4 + wiggle(i, 0.9) * 0.7 + hit * 21,
    tokens: 4 + busy * 74 + wiggle(i, 1.3) * 3 - hit * 26,
    failures: Math.max(0, Math.round(busy * 1.3 + wiggle(i, 2.1) * 0.8 + hit * 9)),
    people: Math.max(1, Math.round(2 + busy * 46 + wiggle(i, 0.7) * 3)),
  };
});
type Key = keyof (typeof DATA)[number];
const METRICS: { key: Key; name: string; show: (v: number) => string }[] = [
  { key: "speed", name: "Response time", show: (v) => `${v.toFixed(1)} s` },
  { key: "failures", name: "Failed tasks", show: (v) => String(v) },
  { key: "tokens", name: "AI usage (tokens)", show: (v) => `${Math.round(v)}K` },
  { key: "people", name: "Active users", show: (v) => String(v) },
];
const W = 960,
  H = 240;

function shape(key: Key) {
  const top = Math.max(...DATA.map((d) => d[key])) * 1.12;
  return DATA.map((d, i) => [(i / (N - 1)) * W, H - (d[key] / top) * H] as const);
}

/** Every number on the page answers to one handle: the moment you are looking at. */
export default function Week() {
  const [at, setAt] = useState(9);
  const [key, setKey] = useState<Key>("speed");
  const [touched, setTouched] = useState(false);
  const [armed, setArmed] = useState(false);
  const [seen, setSeen] = useState(false);
  const points = shape(key),
    [x, y] = points[at] ?? [0, H],
    now = DATA[at];
  const line = points.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join("");
  const found = Math.abs(at - BAD) <= 2;
  const hour = (at % PER_DAY) * 2;
  const when = `${DAYS[Math.floor(at / PER_DAY)]}, ${hour % 12 || 12} ${hour < 12 ? "am" : "pm"}`;

  return (
    <div className="demo" data-found={found || undefined}>
      <div className="demo-bar">
        <p className="demo-hint">Something went wrong one afternoon. Drag to find it.</p>
        <p className="demo-count">{when}</p>
      </div>

      <div className="wk-tiles" role="group" aria-label="Choose what the chart shows">
        {METRICS.map((m) => (
          // own look: each tile also shows its number
          <button key={m.key} type="button" aria-pressed={key === m.key} onClick={() => setKey(m.key)}>
            <span>{m.name}</span>
            <b>{now && m.show(now[m.key])}</b>
          </button>
        ))}
      </div>

      <div className="wk-chart">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="wk-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity=".32" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
            <clipPath id="wk-seen">
              <rect width={x} height={H} />
            </clipPath>
          </defs>
          <path d={line} className="wk-rest" />
          <g clipPath="url(#wk-seen)">
            <path d={`${line}L${W} ${H}L0 ${H}Z`} fill="url(#wk-fill)" />
            <path d={line} className="wk-line" />
          </g>
        </svg>
        <span className="wk-at" style={{ left: `${(x / W) * 100}%` }} aria-hidden="true" />
        <span
          className="wk-dot"
          data-hint={!touched || undefined}
          style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }}
          aria-hidden="true"
        />
        <input
          type="range"
          min={0}
          max={N - 1}
          value={at}
          onChange={(e) => {
            const to = Number(e.target.value);
            setAt(to);
            setTouched(true);
            if (Math.abs(to - BAD) <= 2) setSeen(true);
          }}
          aria-label="Moment in the week"
          aria-valuetext={when}
        />
      </div>
      <div className="wk-days" aria-hidden="true">
        {DAYS.map((d) => (
          <span key={d}>{d.slice(0, 3)}</span>
        ))}
      </div>

      <p className="wk-note" aria-live="polite">
        {found
          ? "Found it. Replies slowed to about 30 seconds and tasks started failing, while just as many people were online."
          : "One handle moves every number, so a slow reply and a failed task show up as the same event."}
      </p>
      <div className="al" data-on={seen || undefined} inert={!seen}>
        <i aria-hidden="true">!</i>
        <p>
          {armed
            ? "Alert is on. Next time, a message arrives before anyone has to look."
            : "11 tasks failed on Thursday afternoon. Want to hear about it sooner next time?"}
        </p>
        <button type="button" className="btn-secondary" onClick={() => setArmed(!armed)}>
          {armed ? "Turn it off" : "Alert me next time"}
        </button>
      </div>
      <p className="demo-foot">Sample data. The real dashboard shows each customer their own.</p>
    </div>
  );
}
