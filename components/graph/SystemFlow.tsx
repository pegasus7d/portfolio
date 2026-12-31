"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { orders, tell } from "@/components/world/orders";
import { SYSTEMS, type Beat, type Glyph } from "./systems";
import Lit from "@/components/world/Lit";
import { useTurn } from "@/hooks/useTurn";
import "@/components/world/boxes.css";
import "@/components/world/world.css";
import "@/components/world/scene.css";
import "./flow.css";

const PATHS: Record<Glyph, string> = {
  ask: "M4 5h16v11H11l-4 4v-4H4z", shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", film: "M3 5h18v14H3zM10 9l5 3-5 3z",
  pieces: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", yes: "M5 12.5l4.5 4.5L19 7.5", judge: "M12 4v16M7 20h10M5 8h14M5 8l-2.5 6h5zM19 8l-2.5 6h5z",
  report: "M6 3h9l4 4v14H6zM9 12h7M9 16h7", done: "M12 3a9 9 0 100 18 9 9 0 000-18zM8 12.2l3 3 5-6",
};
const STEP = 1900;

/** Pick a system I built, send something through it, then ask what happens when it goes wrong. `children` is the chapter's title. */
export default function SystemFlow({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [which, setWhich] = useState(0);
  const [beat, setBeat] = useState<Beat | null>(null);
  const [seen, setSeen] = useState<number[]>([]);
  const [playing, setPlaying] = useState<"run" | "twist" | null>(null);
  const system = SYSTEMS[which], turn = useTurn(which);

  const play = useCallback((n: number, kind: "run" | "twist") => {
    clearTimeout(timer.current);
    const beats = kind === "run" ? SYSTEMS[n].run : SYSTEMS[n].twist.run;
    setPlaying(kind);
    setSeen([]);
    const next = (i: number) => {
      setBeat(beats[i]);
      setSeen((all) => [...all, beats[i].at]);
      if (i + 1 < beats.length) timer.current = setTimeout(() => later(i + 1), STEP);
      else setPlaying(null);
    };
    // While the resume is open the system waits, and so does its weather
    const later = (i: number) => { if (orders.reading) timer.current = setTimeout(() => later(i), 300); else next(i); };
    next(0);
  }, []);
  const pick = (n: number) => { setWhich(n); play(n, "run"); };

  // The first one plays by itself when it comes into view
  useEffect(() => {
    const el = box.current;
    if (!el || reduced) return () => clearTimeout(timer.current);
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      play(0, "run");
    }, { threshold: 0.6 });
    near.observe(el);
    return () => { near.disconnect(); clearTimeout(timer.current); };
  }, [play, reduced]);

  // The weather behind the page follows the system: it storms when something breaks and calms when it recovers
  const mood = beat?.mood;
  useEffect(() => { tell({ mood }); }, [mood]);

  const show = (i: number) => {
    clearTimeout(timer.current);
    setPlaying(null);
    setBeat(system.run.find((b) => b.at === i) ?? null);
    setSeen(Array.from({ length: i + 1 }, (_, k) => k));
  };
  const at = beat?.at ?? 0;

  return (
    <div className="fl" data-trip>
      <div className="scene">
      {children}
      <i data-view="" aria-hidden="true" />
      </div>
      <div className="fl-tabs" role="group" aria-label="Pick a system">
        {SYSTEMS.map((s, i) => <button key={s.slug} type="button" aria-pressed={i === which} onClick={() => pick(i)}>{s.name}</button>)}
      </div>
      <div ref={box} className="fl-card" data-rest="">
      <div className="fl-sky box" data-mood={beat?.mood} style={{ "--at": at } as CSSProperties}>
        <Lit />
        <i className="fl-line" aria-hidden="true" />
        <i className="fl-done" aria-hidden="true" />
        {beat && <span key={which} className="fl-light" aria-hidden="true"><i /></span>}
        <ol className="box-one" data-leaving={turn.leaving || undefined}>
          {SYSTEMS[turn.shown].stops.map((stop, i) => (
            <li key={stop.name} data-here={(beat && at === i) || undefined} data-seen={seen.includes(i) || undefined}>
              <button type="button" onClick={() => show(i)} aria-label={`${stop.name}: ${stop.note}`} aria-current={beat && at === i ? "step" : undefined}>
                <span className="fl-icon">
                  {stop.glyph
                    ? <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[stop.glyph]} /></svg>
                    // eslint-disable-next-line @next/next/no-img-element -- small local logo
                    : stop.logos?.map(([file, label]) => <img key={file} src={`/icons/${file}.svg`} alt={label} width={28} height={28} loading="lazy" />)}
                </span>
                <span className="fl-name"><b>{stop.name}</b><small>{stop.note}</small></span>
                {stop.name === "Queue" && <span className="fl-count">{beat?.waiting ?? 0} waiting</span>}
                {stop.name === "Workers" && <span className="fl-count" role="img" aria-label={`${beat?.workers ?? 1} of 5 workers on`}>{Array.from({ length: 5 }, (_, w) => <i key={w} data-on={w < (beat?.workers ?? 1) || undefined} />)}</span>}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <p className="fl-say on-sea" data-mood={beat?.mood} aria-live="polite"><span key={beat?.say}>{beat?.say ?? "Send something through, and follow the light."}</span></p>
      <div className="fl-do">
        <button type="button" className="btn-primary" disabled={playing === "run"} onClick={() => play(which, "run")}>{system.send}</button>
        <button type="button" className="fl-twist" data-next={(!playing && beat !== null && system.run.includes(beat)) || undefined} disabled={playing === "twist"} onClick={() => play(which, "twist")}>{system.twist.ask}</button>
        <Link className="on-sea" href={`/projects/${system.slug}`}>How I built it <span aria-hidden="true">&rarr;</span></Link>
      </div>
      </div>
    </div>
  );
}
