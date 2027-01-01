"use client";

import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { useWhileInView } from "@/hooks/useInView";
import { useTimer } from "@/hooks/useTimer";
import { wantsCalm } from "@/lib/motion";
import "./play.css";
import "./chapters.css";

const CHAPTERS: Filled<{ when: string; name: string; items: string[] }> = [
  {
    when: "May to Dec 2025",
    name: "Learning the product",
    items: [
      "The first Usage Insights page",
      "Google Sheets connector",
      "Scheduled workflows, screen and server",
      "Live updates while the AI works",
      "Caching that made the chat app faster",
      "Browser tests",
    ],
  },
  {
    when: "Jan to Jun 2026",
    name: "New uploads and a new search",
    items: [
      "File uploads rebuilt on S3 and DuckDB",
      "Vector search moved off Pinecone",
      "Files attached right in the chat",
      "Checks that catch wrong SQL",
      "Sign-in and sharing for connected tools",
      "Usage Insights, second version",
    ],
  },
  {
    when: "Jun to Dec 2026",
    name: "Bigger parts of the product",
    items: [
      "Integrations pages for every role",
      "Review before the AI changes anything",
      "Dashboards on live business data",
      "The online shop workspace",
      "WhatsApp delivery and analytics",
      "Claude Code skills the team shares",
    ],
  },
];

/** Three chapters of the same job. They play by themselves until someone picks one. */
export default function Chapters() {
  const [at, setAt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const held = useRef(false);

  const timer = useTimer();
  useWhileInView(
    root,
    () => {
      if (wantsCalm() || held.current) return;
      timer.start(2600, () => {
        if (!held.current) setAt((a) => Math.min(CHAPTERS.length - 1, a + 1));
      });
      return timer.stop;
    },
    { threshold: 0.5 },
  );

  const now = itemAt(CHAPTERS, at);
  return (
    <div className="ch" ref={root}>
      <div className="ch-line" role="group" aria-label="Chapters">
        {CHAPTERS.map((c, i) => (
          // own look: points on a line of time
          <Button
            look="own"
            key={c.when}
            aria-pressed={i === at}
            data-past={i <= at || undefined}
            onClick={() => {
              held.current = true;
              setAt(i);
            }}
          >
            <i aria-hidden="true" />
            <span>{c.when}</span>
          </Button>
        ))}
      </div>
      <p className="ch-name">{now.name}</p>
      <ul key={at}>
        {now.items.map((item, i) => (
          <li key={item} style={{ animationDelay: `${i * 60}ms` }}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
