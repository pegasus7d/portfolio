"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FACES, ROLES, SHORT, hasWhy, why } from "./cargo";
import { openPier } from "./pier";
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
  const pier = useRef<ReturnType<typeof openPier>>(undefined);

  const fleet = useMemo(() => projects
    .map((p) => ({ ...p, crates: picks.filter((s) => used[s]?.includes(p.slug)) }))
    .sort((a, b) => b.crates.length - a.crates.length || told(b) - told(a))
    .map((p, rank) => ({ ...p, rank })), [picks, projects, used]);
  const matches = fleet.filter((s) => s.crates.length);
  const ship = matches.find((s) => s.slug === asked) ?? matches[0];
  const missing = ship ? picks.filter((s) => !ship.crates.includes(s)) : [];
  const names = useMemo(() => projects.map((p) => p.slug), [projects]);

  useEffect(() => {
    if (!stage.current || !canvas.current) return;
    const open = openPier(canvas.current, stage.current, names, (m) => setMode(m === "ready" ? "sea" : "list"));
    pier.current = open;
    return () => { pier.current = undefined; open.stop(); };
  }, [names]);
  // After the pier is open, so the first orders find it
  useEffect(() => { pier.current?.order({ ships: fleet, chosen: ship?.slug ?? "" }); }, [fleet, ship]);

  const toggle = (skill: string) => { setAsked(null); setPicks((all) => (all.includes(skill) ? all.filter((s) => s !== skill) : [...all, skill].slice(-6))); };
  // Always in the same order in the page, so the browser never has to move them about
  const card = (p: Project) => {
    const s = fleet.find((f) => f.slug === p.slug);
    if (!s) return null;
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
                <i aria-hidden="true">{FACES[skill] ? <img src={`/icons/${FACES[skill]}.svg`} alt="" width={24} height={24} loading="lazy" /> : (SHORT[skill] ?? skill.slice(0, 3))}</i>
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
