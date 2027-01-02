"use client";

import { useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import Button from "@/components/ui/Button";
import Highlights from "@/components/play/Highlights";
import Safe from "@/components/ui/Safe";
import { FACTS } from "@/lib/facts";
import { followScroll } from "@/components/lighthouse/flight";
import { orders } from "@/components/world/orders";
import { useWorldMode } from "@/components/world/useWorldMode";
import { LEADS } from "@/lib/links";
import "@/components/world/world.css";
import "./hero.css";

const FlatScene = dynamic(() => import("@/components/lighthouse/FlatScene"), { ssr: false });

/** How long it took to open a month of questions, and how long it takes now */
const MONTH = "8 s → 0.1 s";
const RESULTS = [
  { value: MONTH, label: "to open a month of questions" },
  { value: String(FACTS.integrations), label: "integrations" },
  { value: String(FACTS.commits), label: "commits at Cimba.ai" },
];

/** One per stop on the flight. The lighthouse changes sides each time, and so do the words. */
const STOPS = [
  {
    value: MONTH,
    text: "to open a month of questions at Cimba.ai, measured on my own computer.",
    right: true,
  },
  {
    value: `${FACTS.integrations} integrations`,
    text: "so one question can reach a company's ads, sales and finance.",
    right: false,
  },
  {
    value: `${FACTS.commits} commits`,
    text: "at Cimba.ai since May 2025, across the product, the backend and the AI agents.",
    right: true,
  },
];

/** Scrolling flies the camera from the sea up to the lamp, stopping at each result, then high above the island. */
export default function Hero() {
  const flat = useWorldMode() === "flat";
  const stage = useRef<HTMLDivElement>(null);

  // Given to the section itself, so a new section element always gets its own start and stop
  const follow = useCallback((section: HTMLElement) => followScroll(section, orders.flight, STOPS.length), []);

  return (
    <section id="intro" ref={follow} className="hero">
      <div ref={stage} data-opening="" className="hero-stage">
        <div className="night world-end hero-back" aria-hidden="true" />
        {flat && (
          <Safe>
            <FlatScene />
          </Safe>
        )}
        {/* The flat picture cannot climb, so it goes dark before the map comes. The 3D scene does not need this. */}
        <div data-dusk className="dusk world-end hero-back" aria-hidden="true" />
        <div data-ends className="world-end hero-ground" aria-hidden="true" />

        <div data-intro className="hero-words">
          <h1 className="rise beam-text" style={{ "--rise-from": "16px" }}>
            Debayan
            <br />
            Biswas
          </h1>
          <p className="on-shore rise hero-job" style={{ "--rise-delay": "100ms" }}>
            Backend engineer specialized in AI systems and integrations.
          </p>
          <div className="rise hero-do" style={{ "--rise-delay": "180ms" }}>
            <Button look="main" href="/#projects">
              {LEADS.projects}
            </Button>
            <Button look="second" href="/#contact">
              {LEADS.contact}
            </Button>
          </div>
          {/* The flight shows these one at a time; without it, they are listed here */}
          <dl className="rise hero-results" style={{ "--rise-delay": "240ms" }}>
            {RESULTS.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Highlights stage={stage} />

        <p data-intro className="steer-hint hero-hint" aria-hidden="true">
          <span className="hero-mouse">Point the light at a star to see what I achieved</span>
          <span className="hero-finger">Tap a star to see what I achieved</span>
        </p>

        {STOPS.map((stop, i) => (
          <div
            key={stop.value}
            data-stop
            data-right={stop.right || undefined}
            style={{
              "--shown": `var(--stop-${i + 1})`,
              "--seen": `var(--stop-${i + 1}-seen)`,
              "--move": `var(--stop-${i + 1}-move)`,
            }}
            className="hero-stop"
          >
            <div>
              <div className="on-shore">
                <p>{stop.value}</p>
                <p>{stop.text}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
