"use client";

import { useEffect, useRef, useState } from "react";
import "./play.css";

const CHAPTERS = [
  { when: "May to December 2025", name: "Learning the product", items: ["The first Usage Insights page", "Google Sheets connector", "Scheduled workflows, screen and server", "Live updates while the AI works", "Caching that made the chat app faster", "Browser tests"] },
  { when: "January to June 2026", name: "Rebuilding the foundations", items: ["File uploads rebuilt on S3 and DuckDB", "Vector search moved off Pinecone", "Files attached right in the chat", "Checks that catch wrong SQL", "Sign-in and sharing for connected tools", "Usage Insights, second version"] },
  { when: "June to December 2026", name: "Owning whole products", items: ["Integrations pages for every role", "Review before the AI changes anything", "Dashboards on live business data", "The online shop workspace", "WhatsApp delivery and analytics", "Claude Code skills the team shares"] },
];

/** Three chapters of the same job. They play by themselves until someone picks one. */
export default function Chapters() {
  const [at, setAt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const held = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const seen = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting && !held.current) timer = setInterval(() => { if (!held.current) setAt((a) => Math.min(CHAPTERS.length - 1, a + 1)); }, 2600);
    }, { threshold: 0.5 });
    if (root.current) seen.observe(root.current);
    return () => { seen.disconnect(); clearInterval(timer); };
  }, []);

  const now = CHAPTERS[at];
  return (
    <div className="ch" ref={root}>
      <div className="ch-line" role="group" aria-label="Chapters">
        {CHAPTERS.map((c, i) => (
          <button key={c.when} type="button" aria-pressed={i === at} data-past={i <= at || undefined} onClick={() => { held.current = true; setAt(i); }}>
            <i aria-hidden="true" /><span>{c.when}</span>
          </button>
        ))}
      </div>
      <p className="ch-name">{now.name}</p>
      <ul key={at}>{now.items.map((item, i) => <li key={item} style={{ animationDelay: `${i * 60}ms` }}>{item}</li>)}</ul>
    </div>
  );
}
