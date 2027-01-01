"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import { itemAt } from "@/lib/list";
import { useInView } from "@/hooks/useInView";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { wantsCalm } from "@/lib/motion";
import { share } from "@/lib/smooth";
import { onTrip } from "@/components/journey/trip";
import Safe from "@/components/ui/Safe";
import type { Job } from "@/lib/jobs";
import { tell } from "@/components/world/orders";
import { useReading } from "@/components/world/useWorldMode";
import Lit from "@/components/world/Lit";
import { TALL, WIDE, along, legs, shown } from "./chart";
import type { Chart, Point } from "./chart";
import { glide } from "./glide";
import JobDemo from "./JobDemos";
import "@/components/world/boxes.css";
import "@/components/world/scene.css";
import "./play.css";
import "./voyage.css";

/** A coastline that is different for each port and the same on every visit */
function coast([x, y]: Point, r: number, seed: number) {
  const n = 40;
  return (
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const k =
        r *
        (1 + 0.2 * Math.sin(a * 2 + seed) + 0.13 * Math.sin(a * 3 + seed * 2.3) + 0.07 * Math.sin(a * 7 + seed * 4.1));
      return `${i ? "L" : "M"}${(x + Math.cos(a) * k * 1.25).toFixed(1)} ${(y + Math.sin(a) * k * 0.86).toFixed(1)}`;
    }).join("") + "Z"
  );
}
/** "Jun to Jul 2024" started in Jun 2024 */
const started = (period: string) => `${period.slice(0, 3)} ${period.match(/20\d\d/)?.[0] ?? ""}`;
/** How long the boat waits at each port, long enough to watch what happens there */
const STAY = 7000;
const line = (l: ReturnType<typeof legs>[number]) => `M${l[0]}C${l[1]} ${l[2]} ${l[3]}`;

/** Where a port lies on both charts, as shares of their size. The styles choose the chart that is shown. */
function lies(port: number) {
  const [wx, wy] = itemAt(WIDE.ports, port),
    [tx, ty] = itemAt(TALL.ports, port);
  return { "--wx": wx / WIDE.w, "--wy": wy / WIDE.h, "--tx": tx / TALL.w, "--ty": ty / TALL.h };
}

function Sea({ chart, p, at }: { chart: Chart; p: number; at: number }) {
  const { w, h, ports, size } = chart;
  const boat = along(chart, p);
  const step = w / 10;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs>
        <radialGradient id={`vy-beam-${w}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="120">
          <stop offset="0" stopColor="var(--gold-bright)" stopOpacity=".75" />
          <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="vy-grid">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${(i + 1) * step} 0V${h}`} />
        ))}
        {Array.from({ length: Math.floor(h / step) }, (_, i) => (
          <path key={i} d={`M0 ${(i + 1) * step}H${w}`} />
        ))}
      </g>
      {/* never changes: the ports of one chart, and the way between them */}
      {ports.map((port, i) => (
        <g key={i}>
          {[2.1, 1.7, 1.34].map((k) => (
            <path
              key={k}
              className="vy-depth"
              data-first={i === 0 || undefined}
              d={coast(port, size * k, i * 1.7 + 1)}
            />
          ))}
          <path
            className="vy-land"
            data-first={i === 0 || undefined}
            data-on={i === at || undefined}
            d={coast(port, size, i * 1.7 + 1)}
          />
        </g>
      ))}
      {/* never changes: the same chart */}
      {legs(chart).map((l, i) => (
        <g key={i}>
          <path className="vy-route" d={line(l)} />
          <path className="vy-wake" d={line(l)} pathLength={1} style={{ strokeDashoffset: 1 - share(p - i) }} />
        </g>
      ))}
      {/* never changes: the same ports */}
      {ports.map(([x, y], i) => {
        const s = size / 40;
        return (
          <g
            key={i}
            transform={`translate(${x} ${y - 38 * s}) scale(${s})`}
            className="vy-light"
            data-first={i === 0 || undefined}
            data-on={i === at || undefined}
          >
            <g transform="translate(0 -30)">
              <g className="vy-beam" fill={`url(#vy-beam-${w})`}>
                <path d="M0 0L120 -17V17Z" />
                <path d="M0 0L-120 -17V17Z" />
              </g>
            </g>
          </g>
        );
      })}
      <g transform={`translate(${boat.x} ${boat.y}) rotate(${boat.turn}) scale(${size / 34})`} className="vy-boat">
        <circle r="26" className="vy-ring" />
        <path d="M-15 -7C-4 -10 9 -7 17 0C9 7 -4 10 -15 7Z" />
        <path d="M-9 -4H1V4H-9Z" className="vy-cabin" />
      </g>
    </svg>
  );
}

/** A logo with real thickness: a stack of slices with the picture on the front */
function Mark({ src, round }: { src: string; round: boolean }) {
  return (
    <span className="vy-mark" data-round={round || undefined} aria-hidden="true">
      <span>
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} style={{ transform: `translateZ(${i - 11}px)` }} />
        ))}
        {/* eslint-disable-next-line @next/next/no-img-element -- small local logo */}
        <img src={src} alt="" width={96} height={96} draggable={false} loading="lazy" />
        {/* eslint-disable-next-line @next/next/no-img-element -- the same logo on the back, so a spin never shows a blank */}
        <img src={src} alt="" width={96} height={96} draggable={false} loading="lazy" />
      </span>
    </span>
  );
}

/** Four ports, one route. Drag the boat, use the slider, or pick a port. `children` is the chapter's title. */
export default function Voyage({ jobs, children }: { jobs: Job[]; children: ReactNode }) {
  const last = jobs.length - 1;
  const [p, setP] = useState(last);
  /** Out of sight, the turning beams and logos hold still: they made the browser lay out the page on every frame */
  const { ref: root, inView: close } = useInView<HTMLDivElement>({ once: false, rootMargin: "200px 0px" });
  const { inView: middle } = useInView({ ref: root, once: false, rootMargin: "-25% 0px -25% 0px" });
  /** While the chart is on screen the boat sails from port to port, until someone takes over */
  const calm = useReducedMotion(),
    inView = middle && !calm;
  const now = useRef(last);
  const halt = useRef<() => void>(undefined);
  const begun = useRef(false);
  const [touring, setTouring] = useState(true);
  const reading = useReading();
  const at = Math.round(p),
    here = jobs[at];

  const set = useCallback((to: number) => {
    now.current = to;
    setP(to);
  }, []);
  const sail = useCallback(
    (to: number, perLeg = 700) => {
      halt.current?.();
      if (wantsCalm()) {
        set(to);
        return;
      }
      const from = now.current;
      halt.current = glide(from, to, Math.max(400, Math.abs(to - from) * perLeg), set);
    },
    [set],
  );

  // In the 3D world the boat is a real one on the water below the chart
  useEffect(() => {
    tell({ port: p });
  }, [p]);
  useEffect(() => () => halt.current?.(), []);
  useEffect(() => {
    if (!inView || !touring || reading) return;
    let timer: ReturnType<typeof setTimeout>;
    if (!begun.current) {
      begun.current = true;
      set(0);
    }
    const next = () => {
      const here = Math.round(now.current),
        to = here === last ? 0 : here + 1;
      // On the guided trip there is only time for a glance at each port
      const quick = onTrip();
      if (quick && here === last) {
        timer = setTimeout(next, STAY);
        return;
      }
      sail(to, to ? (quick ? 900 : 1700) : 700);
      timer = setTimeout(next, quick ? 2300 : STAY + (to ? 1700 : 2100));
    };
    timer = setTimeout(next, onTrip() ? 1300 : STAY - 2000);
    return () => clearTimeout(timer);
  }, [inView, touring, reading, last, sail, set]);

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") {
      if (e.target instanceof Element && e.target.closest("button")) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setTouring(false);
      halt.current?.();
    } else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect(),
      chart = shown(box);
    const x = ((e.clientX - box.left) / box.width) * chart.w,
      y = ((e.clientY - box.top) / box.height) * chart.h;
    let best = 0,
      near = Infinity;
    for (let i = 0; i <= last * 40; i++) {
      const q = along(chart, i / 40),
        d = (q.x - x) ** 2 + (q.y - y) ** 2;
      if (d < near) {
        near = d;
        best = i / 40;
      }
    }
    set(best);
  };
  const drop = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) sail(Math.round(now.current), 500);
  };

  /** Someone who reaches into the card with the keyboard is reading: the boat goes to that port and stays there. Never past another one: their card would come first. */
  const stay = () => {
    if (!touring) return;
    setTouring(false);
    halt.current?.();
    // Another port can be next already, before its card has come
    set(Math.round(now.current) === at ? now.current : at);
    sail(at, 400);
  };

  return (
    <div className="vy" ref={root} data-away={!close || undefined} data-trip>
      <div className="scene">
        {children}
        <div className="vy-chart" onPointerDown={drag} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}>
          <div className="vy-wide">
            <Sea chart={WIDE} p={p} at={at} />
          </div>
          <div className="vy-tall">
            <Sea chart={TALL} p={p} at={at} />
          </div>
          {/* The lighthouse island comes down here at the end of the flight */}
          <i className="vy-landing" data-landing="" aria-hidden="true" style={lies(0)} />
          {jobs.map((job, i) => (
            // own look: a port on the map
            <button
              key={job.id}
              type="button"
              className="vy-port"
              aria-pressed={i === at}
              onClick={() => {
                setTouring(false);
                sail(i);
              }}
              style={lies(i)}
            >
              <Mark src={job.logo} round={i === 0} />
              <b>{job.company.replace(" Systems", "")}</b>
              <span>{started(job.period)}</span>
            </button>
          ))}
        </div>
        <div className="vy-slider">
          <button
            type="button"
            onClick={() => {
              halt.current?.();
              if (touring) sail(Math.round(now.current), 400);
              setTouring(!touring);
            }}
            aria-label={touring ? "Pause the voyage" : "Play the voyage"}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              {touring ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4 2.5v11l9.5-5.5z" />}
            </svg>
          </button>
          <input
            type="range"
            min={0}
            max={last}
            step={0.01}
            value={p}
            onChange={(e) => {
              setTouring(false);
              halt.current?.();
              set(Number(e.target.value));
            }}
            onPointerUp={() => sail(Math.round(now.current), 500)}
            aria-label="Sail through my career"
            style={{ "--sailed": p / last }}
            aria-valuetext={here && `${here.company}, ${here.period}`}
          />
        </div>
      </div>

      <div
        className="vy-jobs box"
        data-rest=""
        role="group"
        aria-label="What I did at each port"
        onPointerDown={() => setTouring(false)}
        onKeyDown={() => setTouring(false)}
        onFocus={stay}
      >
        <Lit fit={at} />
        {jobs.map((job, i) => (
          <article key={job.id} className="box-each" data-on={i === at || undefined} inert={i !== at}>
            <header>
              {/* eslint-disable-next-line @next/next/no-img-element -- small local logo */}
              <img src={job.logo} alt="" width={64} height={40} loading="lazy" />
              <h3>{job.company}</h3>
              <p>{job.jobTitle}</p>
              <p>{job.period}</p>
            </header>
            <div>
              <p className="vy-impact">{job.impact}</p>
              <Safe>
                <JobDemo id={job.id} auto={inView && i === at} />
              </Safe>
              <details>
                <summary>{Math.min(4, job.highlights.length)} things I did there</summary>
                <ul>
                  {job.highlights.slice(0, 4).map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </details>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
