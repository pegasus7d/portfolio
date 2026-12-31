"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { wantsCalm } from "@/lib/motion";
import { onTrip } from "@/components/journey/trip";
import Safe from "@/components/ui/Safe";
import type { GraphNode } from "@/lib/graph-types";
import { glide } from "./glide";
import JobDemo from "./JobDemos";
import "./play.css";
import "./voyage.css";

type Point = [number, number];
interface Chart { w: number; h: number; ports: Point[]; size: number }
/** The same voyage drawn twice: wide for a desk, tall for a phone */
const WIDE: Chart = { w: 1000, h: 400, ports: [[112, 276], [372, 122], [622, 270], [880, 116]], size: 40 };
const TALL: Chart = { w: 360, h: 320, ports: [[50, 236], [136, 86], [226, 226], [310, 78]], size: 22 };

/** Control points for a smooth line through every port */
function legs({ ports }: Chart) {
  return ports.slice(0, -1).map((a, i) => {
    const b = ports[i + 1], before = ports[i - 1] ?? a, after = ports[i + 2] ?? b;
    const k = 0.24;
    return [a, [a[0] + (b[0] - before[0]) * k, a[1] + (b[1] - before[1]) * k], [b[0] - (after[0] - a[0]) * k, b[1] - (after[1] - a[1]) * k], b] as Point[];
  });
}
function along(chart: Chart, p: number) {
  const all = legs(chart), i = Math.min(all.length - 1, Math.floor(p)), t = p - i, u = 1 - t, [a, b, c, d] = all[i];
  const mix = (k: 0 | 1) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
  const slope = (k: 0 | 1) => 3 * u * u * (b[k] - a[k]) + 6 * u * t * (c[k] - b[k]) + 3 * t * t * (d[k] - c[k]);
  return { x: mix(0), y: mix(1), turn: (Math.atan2(slope(1), slope(0)) * 180) / Math.PI };
}
/** A coastline that is different for each port and the same on every visit */
function coast([x, y]: Point, r: number, seed: number) {
  const n = 40;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = r * (1 + 0.2 * Math.sin(a * 2 + seed) + 0.13 * Math.sin(a * 3 + seed * 2.3) + 0.07 * Math.sin(a * 7 + seed * 4.1));
    return `${i ? "L" : "M"}${(x + Math.cos(a) * k * 1.25).toFixed(1)} ${(y + Math.sin(a) * k * 0.86).toFixed(1)}`;
  }).join("") + "Z";
}
/** "Jun to Jul 2024" started in Jun 2024 */
const started = (period = "") => `${period.slice(0, 3)} ${period.match(/20\d\d/)?.[0] ?? ""}`;
/** How long the boat waits at each port, long enough to watch what happens there */
const STAY = 7000;
const line = (l: Point[]) => `M${l[0]}C${l[1]} ${l[2]} ${l[3]}`;

function Sea({ chart, p, at }: { chart: Chart; p: number; at: number }) {
  const { w, h, ports, size } = chart;
  const boat = along(chart, p);
  const step = w / 10;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs>
        <radialGradient id={`vy-beam-${w}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="120"><stop offset="0" stopColor="var(--gold-bright)" stopOpacity=".75" /><stop offset="1" stopColor="var(--gold)" stopOpacity="0" /></radialGradient>
      </defs>
      <g className="vy-grid">
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${(i + 1) * step} 0V${h}`} />)}
        {Array.from({ length: Math.floor(h / step) }, (_, i) => <path key={i} d={`M0 ${(i + 1) * step}H${w}`} />)}
      </g>
      {ports.map((port, i) => (
        <g key={i}>
          {[2.1, 1.7, 1.34].map((k) => <path key={k} className="vy-depth" data-first={i === 0 || undefined} d={coast(port, size * k, i * 1.7 + 1)} />)}
          <path className="vy-land" data-first={i === 0 || undefined} data-on={i === at || undefined} d={coast(port, size, i * 1.7 + 1)} />
        </g>
      ))}
      {legs(chart).map((l, i) => (
        <g key={i}>
          <path className="vy-route" d={line(l)} />
          <path className="vy-wake" d={line(l)} pathLength={1} style={{ strokeDashoffset: 1 - Math.min(1, Math.max(0, p - i)) }} />
        </g>
      ))}
      {ports.map(([x, y], i) => {
        const s = size / 40;
        return (
          <g key={i} transform={`translate(${x} ${y - 38 * s}) scale(${s})`} className="vy-light" data-first={i === 0 || undefined} data-on={i === at || undefined}>
            <g transform="translate(0 -30)"><g className="vy-beam" fill={`url(#vy-beam-${w})`}><path d="M0 0L120 -17V17Z" /><path d="M0 0L-120 -17V17Z" /></g></g>
          </g>
        );
      })}
      <g transform={`translate(${boat.x} ${boat.y}) rotate(${boat.turn}) scale(${size / 34})`} className="vy-boat">
        <circle r="26" className="vy-ring" />
        <path d="M-15 -7C-4 -10 9 -7 17 0C9 7 -4 10 -15 7Z" /><path d="M-9 -4H1V4H-9Z" className="vy-cabin" />
      </g>
    </svg>
  );
}

/** A logo with real thickness: a stack of slices with the picture on the front */
function Mark({ src, round }: { src: string; round: boolean }) {
  return (
    <span className="vy-mark" data-round={round || undefined} aria-hidden="true">
      <span>
        {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ transform: `translateZ(${i - 11}px)` }} />)}
        {/* eslint-disable-next-line @next/next/no-img-element -- small local logo */}
        <img src={src} alt="" width={96} height={96} draggable={false} loading="lazy" />
        {/* eslint-disable-next-line @next/next/no-img-element -- the same logo on the back, so a spin never shows a blank */}
        <img src={src} alt="" width={96} height={96} draggable={false} loading="lazy" />
      </span>
    </span>
  );
}

/** Four ports, one route. Drag the boat, use the slider, or pick a port. */
export default function Voyage({ jobs }: { jobs: GraphNode[] }) {
  const last = jobs.length - 1;
  const [p, setP] = useState(last);
  const root = useRef<HTMLDivElement>(null);
  const now = useRef(last);
  const halt = useRef<() => void>(undefined);
  const begun = useRef(false);
  const [inView, setInView] = useState(false);
  /** Out of sight, the turning beams and logos hold still: they made the browser lay out the page on every frame */
  const [away, setAway] = useState(true);
  const [touring, setTouring] = useState(true);
  const at = Math.round(p);

  const set = useCallback((to: number) => { now.current = to; setP(to); }, []);
  const sail = useCallback((to: number, perLeg = 700) => {
    halt.current?.();
    if (wantsCalm()) { set(to); return; }
    const from = now.current;
    halt.current = glide(from, to, Math.max(400, Math.abs(to - from) * perLeg), set);
  }, [set]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const sight = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting), { rootMargin: "200px 0px" });
    sight.observe(el);
    return () => sight.disconnect();
  }, []);
  // While the chart is on screen the boat sails from port to port, until someone takes over
  useEffect(() => {
    const el = root.current;
    if (!el || wantsCalm()) return;
    const near = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "-25% 0px -25% 0px" });
    near.observe(el);
    return () => { near.disconnect(); halt.current?.(); };
  }, []);
  useEffect(() => {
    if (!inView || !touring) return;
    let timer: ReturnType<typeof setTimeout>;
    if (!begun.current) { begun.current = true; set(0); }
    const next = () => {
      const here = Math.round(now.current), to = here === last ? 0 : here + 1;
      // On the guided trip there is only time for a glance at each port
      const quick = onTrip();
      if (quick && here === last) { timer = setTimeout(next, STAY); return; }
      sail(to, to ? (quick ? 900 : 1700) : 700);
      timer = setTimeout(next, quick ? 2300 : STAY + (to ? 1700 : 2100));
    };
    timer = setTimeout(next, onTrip() ? 1300 : STAY - 2000);
    return () => clearTimeout(timer);
  }, [inView, touring, last, sail, set]);

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") {
      if ((e.target as Element).closest("button")) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setTouring(false);
      halt.current?.();
    } else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    // The styles show the tall map until the screen is 768 wide, and the page keeps 24 free on each side
    const box = e.currentTarget.getBoundingClientRect(), chart = box.width < 720 ? TALL : WIDE;
    const x = ((e.clientX - box.left) / box.width) * chart.w, y = ((e.clientY - box.top) / box.height) * chart.h;
    let best = 0, near = Infinity;
    for (let i = 0; i <= last * 40; i++) {
      const q = along(chart, i / 40), d = (q.x - x) ** 2 + (q.y - y) ** 2;
      if (d < near) { near = d; best = i / 40; }
    }
    set(best);
  };
  const drop = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) sail(Math.round(now.current), 500);
  };

  return (
    <div className="vy" ref={root} data-away={away || undefined} data-trip data-trip-skip={120}>
      <div className="vy-chart" onPointerDown={drag} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}>
        <div className="vy-wide"><Sea chart={WIDE} p={p} at={at} /></div>
        <div className="vy-tall"><Sea chart={TALL} p={p} at={at} /></div>
        {/* The lighthouse island comes down here at the end of the flight */}
        <i className="vy-landing" data-landing="" aria-hidden="true" style={{ "--wx": WIDE.ports[0][0] / WIDE.w, "--wy": WIDE.ports[0][1] / WIDE.h, "--tx": TALL.ports[0][0] / TALL.w, "--ty": TALL.ports[0][1] / TALL.h } as React.CSSProperties} />
        {jobs.map((job, i) => (
          <button
            key={job.id} type="button" className="vy-port" aria-pressed={i === at} onClick={() => { setTouring(false); sail(i); }}
            style={{ "--wx": WIDE.ports[i][0] / WIDE.w, "--wy": WIDE.ports[i][1] / WIDE.h, "--tx": TALL.ports[i][0] / TALL.w, "--ty": TALL.ports[i][1] / TALL.h } as React.CSSProperties}
          >
            {job.logo && <Mark src={job.logo} round={i === 0} />}
            <b>{job.company?.replace(" Systems", "")}</b><span>{started(job.period)}</span>
          </button>
        ))}
      </div>
      <div className="vy-slider">
        <button type="button" onClick={() => { halt.current?.(); if (touring) sail(Math.round(now.current), 400); setTouring(!touring); }} aria-label={touring ? "Pause the voyage" : "Play the voyage"}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">{touring ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4 2.5v11l9.5-5.5z" />}</svg>
        </button>
        <input type="range" min={0} max={last} step={0.01} value={p} onChange={(e) => { setTouring(false); halt.current?.(); set(Number(e.target.value)); }} onPointerUp={() => sail(Math.round(now.current), 500)} aria-label="Sail through my career" style={{ "--sailed": p / last } as React.CSSProperties} aria-valuetext={`${jobs[at].company}, ${jobs[at].period}`} />
      </div>

      <div className="vy-jobs" role="group" aria-label="What I did at each port" onPointerDown={() => setTouring(false)} onKeyDown={() => setTouring(false)}>
        {jobs.map((job, i) => (
          <article key={job.id} data-on={i === at || undefined} inert={i !== at}>
            <header>
              {/* eslint-disable-next-line @next/next/no-img-element -- small local logo */}
              {job.logo && <img src={job.logo} alt="" width={64} height={40} loading="lazy" />}
              <h3>{job.company}</h3>
              <p>{job.jobTitle}</p>
              <p>{job.period}</p>
            </header>
            <div>
              <p className="vy-impact">{job.impact}</p>
              <Safe><JobDemo id={job.id} auto={inView && i === at} /></Safe>
              <details>
                <summary>{Math.min(4, job.highlights?.length ?? 0)} things I did there</summary>
                <ul>{job.highlights?.slice(0, 4).map((h) => <li key={h}>{h}</li>)}</ul>
              </details>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
