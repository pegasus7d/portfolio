"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { tell } from "@/components/world/orders";
import { useWorldMode } from "@/components/world/useWorldMode";
import Lit from "@/components/world/Lit";
import { useTurn } from "@/hooks/useTurn";
import { FACES, ROLES, SHORT, hasWhy, why } from "./cargo";
import { openPier } from "./pier";
import "@/components/world/boxes.css";
import "@/components/play/play.css";
import "@/components/world/world.css";
import "@/components/world/scene.css";
import "./harbour.css";

interface Project { slug: string; title: string }
interface Props {
  groups: { label: string; items: readonly string[] }[];
  projects: Project[];
  /** The projects each skill was used in */
  used: Record<string, string[]>;
  /** The chapter's title */
  children: ReactNode;
}

/** Equal matches: the one whose use of the skills is described comes first */
const told = (p: { slug: string; crates: string[] }) => p.crates.filter((s) => hasWhy(p.slug, s)).length;

/**
 * Each project is a ship and each skill it used is a crate on deck. Pick what you need
 * and the best matches come in to dock, nearest first. Everything the picture shows is
 * also here as text, and weak or old devices get the same ranking as a list.
 */
export default function SkillHarbour({ groups, projects, used, children }: Props) {
  const [picks, setPicks] = useState<string[]>(ROLES[0].needs);
  const [asked, setAsked] = useState<string | null>(null);
  const world = useWorldMode(), mode = world === "afloat" ? "sea" : world === "flat" ? "list" : "wait";
  const stage = useRef<HTMLDivElement>(null);

  const fleet = useMemo(() => projects
    .map((p) => ({ ...p, crates: picks.filter((s) => used[s]?.includes(p.slug)) }))
    .sort((a, b) => b.crates.length - a.crates.length || told(b) - told(a))
    .map((p, rank) => ({ ...p, rank })), [picks, projects, used]);
  const matches = useMemo(() => fleet.filter((s) => s.crates.length), [fleet]);
  const ship = useMemo(() => matches.find((s) => s.slug === asked) ?? matches[0], [matches, asked]);
  // The card below keeps its last answer until those words have faded out
  const answer = useMemo(() => ({ fleet, picks, ship }), [fleet, picks, ship]), { shown, leaving } = useTurn(answer);
  const missing = shown.ship ? shown.picks.filter((s) => !shown.ship.crates.includes(s)) : [];

  useEffect(() => (stage.current ? openPier(stage.current) : undefined), []);
  // The ships themselves are in the world behind the page
  useEffect(() => { tell({ ships: fleet, chosen: ship?.slug ?? "" }); }, [fleet, ship]);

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
      <div className="scene">
      {children}
      <div className="hb-roles" role="group" aria-label="What are you hiring for?">
        <span className="on-sea">I need someone for</span>
        {ROLES.map((r) => <button key={r.name} type="button" aria-pressed={r.needs.length === picks.length && r.needs.every((n) => picks.includes(n))} onClick={() => { setAsked(null); setPicks(r.needs); }}>{r.name}</button>)}
      </div>

      <div className="hb-stage" ref={stage} data-mode={mode} data-stage="" data-view="">
        <div className="hb-names" role="group" aria-label="Projects, best match first">{projects.map(card)}</div>
      </div>
      </div>

      <div className="hb-card box" data-rest="">
        <Lit fit={0} />
        <div className="hb-answer box-one" data-on="" data-leaving={leaving || undefined}>{shown.ship ? <>
          <header>
            <p aria-live="polite"><b>{shown.ship.title}</b> used {shown.ship.crates.length} of the {shown.picks.length} skills you need</p>
            <Link href={`/projects/${shown.ship.slug}`}>See the project <span aria-hidden="true">&rarr;</span></Link>
          </header>
          <ul>
            {shown.ship.crates.map((skill) => (
              <li key={skill}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small local logo */}
                <i aria-hidden="true">{FACES[skill] ? <img src={`/icons/${FACES[skill]}.svg`} alt="" width={24} height={24} loading="lazy" /> : (SHORT[skill] ?? skill.slice(0, 3))}</i>
                <p><b>{skill}</b>{why(shown.ship.slug, skill)}</p>
              </li>
            ))}
          </ul>
          {missing.length > 0 && <p className="hb-miss">Not in this one: {missing.map((s) => { const other = shown.fleet.find((m) => m.slug !== shown.ship.slug && m.crates.includes(s)); return other ? `${s} (see ${other.title})` : s; }).join(", ")}.</p>}
        </> : <p className="hb-none">{shown.picks.length ? "No project on this site used those yet." : "Pick a skill below to bring a ship in."}</p>}</div>
      </div>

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
