"use client";

import Link from "next/link";
import { useState } from "react";
import "./play.css";

interface Props {
  groups: { label: string; items: readonly string[] }[];
  /** Which projects used each skill */
  used: Record<string, { slug: string; title: string }[]>;
}

/** Tap a skill to see where it was used. */
export default function SkillFinder({ groups, used }: Props) {
  const [pick, setPick] = useState("Java");
  const where = used[pick] ?? [];
  return (
    <div className="mt-10">
      <div className="sk-answer" aria-live="polite">
        <p><b>{pick}</b>{where.length ? ` in ${where.length} ${where.length === 1 ? "project" : "projects"}` : ". No project on this site shows it yet."}</p>
        <div key={pick}>{where.map((p) => <Link key={p.slug} href={`/projects/${p.slug}`}>{p.title} <span aria-hidden="true">&rarr;</span></Link>)}</div>
      </div>
      <div className="mt-6 grid min-w-0 gap-6 sm:grid-cols-2">
        {groups.map((group) => (
          <div key={group.label} className="min-w-0 rounded-3xl bg-[var(--surface)]/60 p-6">
            <h3 className="text-xl font-semibold">{group.label}</h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {group.items.map((skill) => (
                <button key={skill} type="button" className="sk" aria-pressed={pick === skill} data-used={used[skill]?.length ? "" : undefined} onClick={() => setPick(skill)}>{skill}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
