"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import { arrange, PLACES } from "./arrange";
import "./play.css";
import "./sky.css";

interface Project { slug: string; title: string }
interface Props {
  groups: { label: string; items: readonly string[] }[];
  projects: Project[];
  /** The projects each skill was used in */
  used: Record<string, string[]>;
}

const ROLES: { name: string; needs: string[] }[] = [
  { name: "Backend", needs: ["Java", "PostgreSQL", "Redis", "REST APIs"] },
  { name: "AI engineer", needs: ["Python", "Java", "PostgreSQL", "CI/CD"] },
  { name: "Full stack", needs: ["React", "TypeScript", "PostgreSQL", "REST APIs"] },
  { name: "Platform", needs: ["Kubernetes", "Docker", "Redis", "CI/CD"] },
];

/** Pick what you are hiring for, and the projects that used it light up as constellations. */
export default function SkillSky({ groups, projects, used }: Props) {
  const [picks, setPicks] = useState<string[]>(ROLES[0].needs);
  const score = useMemo(() => Object.fromEntries(projects.map((p) => [p.slug, picks.filter((s) => used[s]?.includes(p.slug)).length])), [picks, projects, used]);
  const best = [...projects].sort((a, b) => score[b.slug] - score[a.slug])[0];
  const toggle = (skill: string) => setPicks((all) => (all.includes(skill) ? all.filter((s) => s !== skill) : [...all, skill].slice(-6)));

  const shown = useMemo(() => picks.filter((s) => used[s]?.length), [picks, used]);
  const wide = useMemo(() => arrange(shown, used, projects, false), [shown, used, projects]);
  const tallSky = useMemo(() => arrange(shown, used, projects, true), [shown, used, projects]);
  const lost = picks.filter((s) => !used[s]?.length);

  return (
    <div className="sy">
      <div className="sy-roles" role="group" aria-label="What are you hiring for?">
        <span>I need someone for</span>
        {ROLES.map((r) => <button key={r.name} type="button" aria-pressed={r.needs.length === picks.length && r.needs.every((n) => picks.includes(n))} onClick={() => setPicks(r.needs)}>{r.name}</button>)}
      </div>

      <div className="sy-sky">
        <i className="sy-dust" aria-hidden="true" />
        {[false, true].map((tall) => (
          <svg key={String(tall)} className={tall ? "sy-tall" : "sy-wide"} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {shown.flatMap((skill) => used[skill].map((slug) => {
              const [x, y] = (tall ? tallSky : wide)[skill], p = PLACES[slug];
              return p && <line key={skill + slug} x1={x} y1={y} x2={p[tall ? 2 : 0]} y2={p[tall ? 3 : 1]} />;
            }))}
          </svg>
        ))}
        {projects.map((p) => {
          const at = PLACES[p.slug];
          if (!at) return null;
          return (
            <Link key={p.slug} href={`/projects/${p.slug}`} className="sy-star" data-lit={score[p.slug] || undefined} style={{ "--x": at[0], "--y": at[1], "--tx": at[2], "--ty": at[3], "--s": score[p.slug] } as CSSProperties}>
              <i aria-hidden="true" /><b>{p.title}</b><span>{score[p.slug] ? `${score[p.slug]} of ${picks.length}` : ""}</span>
            </Link>
          );
        })}
        {shown.map((skill) => {
          const [x, y] = wide[skill], [tx, ty] = tallSky[skill];
          return <span key={skill} className="sy-skill" style={{ "--x": x, "--y": y, "--tx": tx, "--ty": ty } as CSSProperties} aria-hidden="true">{skill}</span>;
        })}
      </div>

      <p className="sy-say" aria-live="polite">
        {!picks.length ? "Pick a skill to light up the sky." : score[best.slug] ? <><b>{best.title}</b> used {score[best.slug]} of the {picks.length} you picked. <Link href={`/projects/${best.slug}`}>See it <span aria-hidden="true">&rarr;</span></Link></> : "Those are not in a project on this site yet."}
        {lost.length > 0 && score[best.slug] > 0 && <span> {lost.join(", ")} {lost.length === 1 ? "is" : "are"} not in a project here yet.</span>}
      </p>

      <div className="sy-picks">
        {groups.map((g) => (
          <div key={g.label} role="group" aria-label={g.label}>
            <h3>{g.label}</h3>
            <div>{g.items.map((skill) => <button key={skill} type="button" className="sk" aria-pressed={picks.includes(skill)} onClick={() => toggle(skill)}>{skill}</button>)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
