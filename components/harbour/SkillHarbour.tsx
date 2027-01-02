"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import Button from "@/components/ui/Button";
import SmallPicture from "@/components/ui/SmallPicture";
import { tell } from "@/components/world/orders";
import { useWorldMode } from "@/components/world/useWorldMode";
import { itemAt } from "@/lib/list";
import Choices from "@/components/ui/Choices";
import Fold from "@/components/ui/Fold";
import Lit from "@/components/world/Lit";
import { useTurn } from "@/hooks/useTurn";
import { LEADS } from "@/lib/links";
import { FACES, ROLES, SHORT, hasWhy, why } from "./cargo";
import { openPier } from "./pier";
import "@/components/world/boxes.css";
import "@/components/world/world.css";
import "@/components/world/scene.css";
import "./harbour.css";

interface Project {
  slug: string;
  title: string;
}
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
  const world = useWorldMode(),
    mode = world === "afloat" ? "sea" : world === "flat" ? "list" : "wait";
  const stage = useRef<HTMLDivElement>(null);

  const fleet = useMemo(
    () =>
      projects
        .map((p) => ({ ...p, crates: picks.filter((s) => used[s]?.includes(p.slug)) }))
        .sort((a, b) => b.crates.length - a.crates.length || told(b) - told(a))
        .map((p, rank) => ({ ...p, rank })),
    [picks, projects, used],
  );
  const matches = useMemo(() => fleet.filter((s) => s.crates.length), [fleet]);
  const ship = useMemo(() => matches.find((s) => s.slug === asked) ?? matches[0], [matches, asked]);
  // The card below keeps its last answer until those words have faded out
  const answer = useMemo(() => ({ fleet, picks, ship }), [fleet, picks, ship]),
    { shown, leaving } = useTurn(answer);
  const best = shown.ship,
    missing = best ? shown.picks.filter((s) => !best.crates.includes(s)) : [];

  useEffect(() => (stage.current ? openPier(stage.current) : undefined), []);
  // The ships themselves are in the world behind the page
  useEffect(() => {
    tell({ ships: fleet, chosen: ship?.slug ?? "" });
  }, [fleet, ship]);

  const toggle = (skill: string) => {
    setAsked(null);
    setPicks((all) => (all.includes(skill) ? all.filter((s) => s !== skill) : [...all, skill].slice(-6)));
  };
  // Always in the same order in the page, so the browser never has to move them about
  const card = (s: (typeof fleet)[number]) => {
    const place = s.crates.length ? matches.indexOf(s) + 1 : 0;
    return (
      // own look: the name over a ship at sea
      <Button
        look="own"
        key={s.slug}
        data-ship={s.slug}
        data-place={place || undefined}
        data-low={place > 3 || undefined}
        aria-pressed={ship?.slug === s.slug}
        // off for now: a ship without a match is not at sea. Only the roles and skills change that, never this button
        disabled={!place}
        style={{ order: s.rank }}
        onClick={() => setAsked(s.slug)}
      >
        {place > 0 && <i aria-hidden="true">{place}</i>}
        <b>{s.title}</b>
        {place > 0 && (
          <span>
            {s.crates.length} of {picks.length}
          </span>
        )}
      </Button>
    );
  };

  return (
    <div className="hb" data-trip>
      <div className="scene">
        {children}
        <Choices
          className="hb-roles"
          label="What are you hiring for?"
          names={ROLES.map((r) => r.name)}
          before={<span className="on-sea">I need someone for</span>}
          at={ROLES.findIndex((r) => r.needs.length === picks.length && r.needs.every((n) => picks.includes(n)))}
          onPick={(i) => {
            setAsked(null);
            setPicks(itemAt(ROLES, i).needs);
          }}
        />

        <div className="hb-stage" ref={stage} data-mode={mode} data-stage="" data-view="">
          <div className="hb-names" role="group" aria-label="Projects, best match first">
            {projects.flatMap((p) => fleet.filter((s) => s.slug === p.slug)).map(card)}
          </div>
        </div>
      </div>

      <div className="hb-card box" data-rest="">
        <Lit fit={0} />
        <div className="hb-answer box-one" data-on="" data-leaving={leaving || undefined}>
          {best ? (
            <>
              <header>
                <p aria-live="polite">
                  <b>{best.title}</b> used {best.crates.length} of the {shown.picks.length} skills you need
                </p>
                <Link href={`/projects/${best.slug}`}>
                  {LEADS.project} <span aria-hidden="true">&rarr;</span>
                </Link>
              </header>
              <ul>
                {best.crates.map((skill) => (
                  <li key={skill}>
                    <i aria-hidden="true">
                      {FACES[skill] ? (
                        <SmallPicture src={`/icons/${FACES[skill]}.svg`} alt="" width={24} height={24} />
                      ) : (
                        (SHORT[skill] ?? skill.slice(0, 3))
                      )}
                    </i>
                    <p>
                      <b>{skill}</b>
                      {why(best.slug, skill)}
                    </p>
                  </li>
                ))}
              </ul>
              {missing.length > 0 && (
                <p className="hb-miss">
                  {"Not in this one: "}
                  {missing
                    .map((s) => {
                      const other = shown.fleet.find((m) => m.slug !== best.slug && m.crates.includes(s));
                      return other ? `${s} (see ${other.title})` : s;
                    })
                    .join(", ")}
                  .
                </p>
              )}
            </>
          ) : (
            <p className="hb-none">
              {shown.picks.length
                ? "No project on this site used those yet."
                : "Pick a skill below to bring a ship in."}
            </p>
          )}
        </div>
      </div>

      <Fold look="gold" title="Need something else? Pick single skills" className="hb-more">
        <div className="hb-picks">
          {groups.map((g) => (
            <div key={g.label} role="group" aria-label={g.label}>
              <h3>{g.label}</h3>
              <div>
                {g.items.map((skill) => (
                  // own look: one of thirty small skills, and several can be chosen
                  <Button
                    look="own"
                    key={skill}
                    className="sk"
                    aria-pressed={picks.includes(skill)}
                    onClick={() => toggle(skill)}
                  >
                    {skill}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Fold>
    </div>
  );
}
