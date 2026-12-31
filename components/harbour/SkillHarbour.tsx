"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { isLight } from "@/lib/light";
import { FACES, ROLES, SHORT, hasWhy, why } from "./cargo";
import type { Harbour } from "./harbour";
import "../play/play.css";
import "./harbour.css";

interface Project { slug: string; title: string }
interface Props {
  groups: { label: string; items: readonly string[] }[];
  projects: Project[];
  /** The projects each skill was used in */
  used: Record<string, string[]>;
}

/** Equal matches: the one whose use of the skills is described comes first */
const told = (p: { slug: string; crates: string[] }) => p.crates.filter((s) => hasWhy(p.slug, s)).length;

/**
 * Each project is a ship and each skill it used is a crate on deck. Pick what you need
 * and the best matches come in to dock, nearest first. Everything the picture shows is
 * also here as text, and weak or old devices get the same ranking as a list.
 */
export default function SkillHarbour({ groups, projects, used }: Props) {
  const [picks, setPicks] = useState<string[]>(ROLES[0].needs);
  const [asked, setAsked] = useState<string | null>(null);
  const [mode, setMode] = useState<"wait" | "sea" | "list">("wait");
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const harbour = useRef<Harbour>(undefined);
  const redraw = useRef<() => void>(undefined);

  const fleet = useMemo(() => projects
    .map((p) => ({ ...p, crates: picks.filter((s) => used[s]?.includes(p.slug)) }))
    .sort((a, b) => b.crates.length - a.crates.length || told(b) - told(a))
    .map((p, rank) => ({ ...p, rank })), [picks, projects, used]);
  const matches = fleet.filter((s) => s.crates.length);
  const ship = matches.find((s) => s.slug === asked) ?? matches[0];
  const missing = ship ? picks.filter((s) => !ship.crates.includes(s)) : [];
  const names = useMemo(() => projects.map((p) => p.slug), [projects]);

  const latest = useRef({ fleet, chosen: ship?.slug ?? "" });
  useEffect(() => {
    latest.current = { fleet, chosen: ship?.slug ?? "" };
    harbour.current?.load(fleet);
    harbour.current?.choose(ship?.slug ?? "");
    redraw.current?.();
  }, [fleet, ship]);

  useEffect(() => {
    const el = stage.current, surface = canvas.current;
    if (!el || !surface) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let gone = false, starting = false, seen = false, frame = 0, last = 0, time = 0, slow = 0, frames = 0;
    let ratio = Math.min(window.devicePixelRatio || 1, el.clientWidth < 640 ? 1.5 : 1.75);
    const names3d = [...el.querySelectorAll<HTMLElement>("[data-ship]")];

    const widths = new Map<Element, number>();
    const measure = new ResizeObserver((all) => all.forEach((e) => widths.set(e.target, (e.target as HTMLElement).offsetWidth / 2)));
    names3d.forEach((n) => measure.observe(n));
    const draw = (still = false) => {
      const h = harbour.current;
      if (!h) return;
      h.render(time, still);
      const taken: [number, number, number][] = [];
      const inOrder = names3d.slice().sort((a, b) => Number(a.style.order) - Number(b.style.order));
      for (const name of inOrder) {
        const at = h.labels.get(name.dataset.ship!);
        name.style.visibility = at?.seen ? "visible" : "hidden";
        // Names stay whole at the edges
        const half = widths.get(name) ?? 0;
        if (!at?.seen) continue;
        const x = Math.min(el.clientWidth - half - 8, Math.max(half + 8, at.x * el.clientWidth));
        let y = at.y * el.clientHeight;
        for (let again = 0; again < 8; again++) { const hit = taken.find(([tx, ty, th]) => Math.abs(tx - x) < th + half + 4 && Math.abs(ty - y) < 44); if (!hit) break; y = hit[1] - 44; }
        taken.push([x, y, half]);
        name.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
    };
    const tick = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      time += dt / 1000;
      if (++frames > 40) slow = dt > 26 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 30) {
        slow = 0;
        if (ratio <= 0.7) return setMode("list");
        ratio = Math.max(0.7, ratio * 0.8);
        harbour.current?.resize(el.clientWidth, el.clientHeight, ratio);
      }
      draw();
      frame = requestAnimationFrame(tick);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      if (!harbour.current || !seen || document.hidden) return;
      if (calm.matches) return draw(true);
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    redraw.current = () => { if (calm.matches) draw(true); };
    const start = async () => {
      if (starting) return;
      starting = true;
      try {
        if (isLight() || !document.createElement("canvas").getContext("webgl2")) throw new Error("use the list");
        const { createHarbour } = await import("./harbour");
        if (gone) return;
        const made = await createHarbour(surface, names, () => redraw.current?.());
        if (gone) return made.dispose();
        harbour.current = made;
        made.resize(el.clientWidth, el.clientHeight, ratio);
        made.load(latest.current.fleet);
        made.choose(latest.current.chosen);
        setMode("sea");
        play();
      } catch {
        if (!gone) setMode("list");
      }
    };
    const idle = (run: () => void) => ("requestIdleCallback" in window ? window.requestIdleCallback(run, { timeout: 1500 }) : setTimeout(run, 300));
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); idle(start); } }, { rootMargin: "80% 0px" });
    const sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; play(); });
    const sizes = new ResizeObserver(() => { harbour.current?.resize(el.clientWidth, el.clientHeight, ratio); if (calm.matches) draw(true); });
    const lost = (e: Event) => { e.preventDefault(); setMode("list"); };
    near.observe(el); sight.observe(el); sizes.observe(el);
    document.addEventListener("visibilitychange", play);
    surface.addEventListener("webglcontextlost", lost);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      near.disconnect(); sight.disconnect(); sizes.disconnect(); measure.disconnect();
      document.removeEventListener("visibilitychange", play);
      surface.removeEventListener("webglcontextlost", lost);
      harbour.current?.dispose();
      harbour.current = undefined;
    };
  }, [names]);

  const toggle = (skill: string) => { setAsked(null); setPicks((all) => (all.includes(skill) ? all.filter((s) => s !== skill) : [...all, skill].slice(-6))); };
  const card = (p: Project) => {
    const s = fleet.find((f) => f.slug === p.slug)!;
    const place = s.crates.length ? matches.indexOf(s) + 1 : 0;
    return (
      <button key={p.slug} type="button" data-ship={p.slug} data-place={place || undefined} data-low={place > 3 || undefined} aria-pressed={ship?.slug === p.slug} disabled={!place} style={{ order: s.rank }} onClick={() => setAsked(p.slug)}>
        {place > 0 && <i aria-hidden="true">{place}</i>}<b>{p.title}</b>{place > 0 && <span>{s.crates.length} of {picks.length}</span>}
      </button>
    );
  };

  return (
    <div className="hb" data-trip>
      <div className="hb-roles" role="group" aria-label="What are you hiring for?">
        <span>I need someone for</span>
        {ROLES.map((r) => <button key={r.name} type="button" aria-pressed={r.needs.length === picks.length && r.needs.every((n) => picks.includes(n))} onClick={() => { setAsked(null); setPicks(r.needs); }}>{r.name}</button>)}
      </div>

      <div className="hb-stage" ref={stage} data-mode={mode}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className="hb-names" role="group" aria-label="Projects, best match first">{projects.map(card)}</div>
      </div>

      {ship ? (
        <div className="hb-card" key={ship.slug + picks.join()}>
          <header>
            <p aria-live="polite"><b>{ship.title}</b> used {ship.crates.length} of the {picks.length} skills you need</p>
            <Link href={`/projects/${ship.slug}`}>See the project <span aria-hidden="true">&rarr;</span></Link>
          </header>
          <ul>
            {ship.crates.map((skill) => (
              <li key={skill}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small local logo */}
                <i aria-hidden="true">{FACES[skill] ? <img src={`/icons/${FACES[skill]}.svg`} alt="" width={24} height={24} /> : (SHORT[skill] ?? skill.slice(0, 3))}</i>
                <p><b>{skill}</b>{why(ship.slug, skill)}</p>
              </li>
            ))}
          </ul>
          {missing.length > 0 && <p className="hb-miss">Not in this one: {missing.map((s) => { const other = matches.find((m) => m.slug !== ship.slug && m.crates.includes(s)); return other ? `${s} (see ${other.title})` : s; }).join(", ")}.</p>}
        </div>
      ) : <p className="hb-none">{picks.length ? "No project on this site used those yet." : "Pick a skill below to bring a ship in."}</p>}

      <details className="hb-more">
        <summary>Need something else? Pick single skills</summary>
        <div className="hb-picks">
          {groups.map((g) => (
            <div key={g.label} role="group" aria-label={g.label}>
              <h3>{g.label}</h3>
              <div>{g.items.map((skill) => <button key={skill} type="button" className="sk" aria-pressed={picks.includes(skill)} onClick={() => toggle(skill)}>{skill}</button>)}</div>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
