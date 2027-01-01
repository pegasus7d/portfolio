"use client";

import { useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Highlights from "@/components/play/Highlights";
import Safe from "@/components/ui/Safe";
import { FACTS } from "@/lib/facts";
import { followScroll } from "@/components/lighthouse/flight";
import { orders } from "@/components/world/orders";
import { useWorldMode } from "@/components/world/useWorldMode";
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
    side: "landscape:ml-auto",
  },
  {
    value: `${FACTS.integrations} integrations`,
    text: "so one question can reach a company's ads, sales and finance.",
    side: "",
  },
  {
    value: `${FACTS.commits} commits`,
    text: "at Cimba.ai since May 2025, across the product, the backend and the AI agents.",
    side: "landscape:ml-auto",
  },
];

/** Scrolling flies the camera from the sea up to the lamp, stopping at each result, then high above the island. */
export default function Hero() {
  const flat = useWorldMode() === "flat";
  const stage = useRef<HTMLDivElement>(null);

  // Given to the section itself, so a new section element always gets its own start and stop
  const follow = useCallback((section: HTMLElement) => followScroll(section, orders.flight, STOPS.length), []);

  return (
    <section id="intro" ref={follow} className="relative -mt-16 h-[480svh] motion-reduce:h-auto">
      <div
        ref={stage}
        data-opening=""
        className="sticky top-0 flex h-[100svh] flex-col overflow-hidden px-4 pt-28 sm:px-6 motion-reduce:relative landscape:justify-center landscape:pt-16"
      >
        <div className="night world-end absolute inset-0" aria-hidden="true" />
        {flat && (
          <Safe>
            <FlatScene />
          </Safe>
        )}
        {/* The flat picture cannot climb, so it goes dark before the map comes. The 3D scene does not need this. */}
        <div data-dusk className="dusk world-end absolute inset-0 bg-bg" aria-hidden="true" />
        <div
          data-ends
          className="world-end absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-bg via-bg/40 to-transparent landscape:h-40 landscape:via-transparent"
          aria-hidden="true"
        />

        <div data-intro className="relative mx-auto w-full max-w-5xl">
          <h1 className="rise beam-text w-fit text-5xl font-bold lg:text-6xl" style={{ "--rise-from": "16px" }}>
            Debayan
            <br />
            Biswas
          </h1>
          <p
            className="on-shore rise mt-4 max-w-md text-base text-primary/85 sm:text-xl"
            style={{ "--rise-delay": "100ms" }}
          >
            Backend engineer specialized in AI systems and integrations.
          </p>
          <div className="rise mt-8 flex flex-wrap gap-4" style={{ "--rise-delay": "180ms" }}>
            <Link href="/#projects" className="btn-primary">
              View projects
            </Link>
            <Link href="/#contact" className="btn-secondary">
              Contact
            </Link>
          </div>
          {/* The flight shows these one at a time; without it, they are listed here */}
          <dl className="rise mt-12 hidden gap-6 motion-reduce:flex sm:gap-12" style={{ "--rise-delay": "240ms" }}>
            {RESULTS.map((r) => (
              <div key={r.label} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-xs text-primary/90 sm:text-sm">{r.label}</dt>
                <dd className="whitespace-nowrap text-base font-semibold sm:text-xl">{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Highlights stage={stage} />

        <p
          data-intro
          className="steer-hint absolute inset-x-0 bottom-40 sm:bottom-28 text-center text-sm text-primary/80"
          aria-hidden="true"
        >
          <span className="pointer-coarse:hidden">Point the light at a star to see what I achieved</span>
          <span className="hidden pointer-coarse:inline">Tap a star to see what I achieved</span>
        </p>

        {STOPS.map((stop, i) => (
          <div
            key={stop.value}
            data-stop
            style={{
              "--shown": `var(--stop-${i + 1})`,
              "--seen": `var(--stop-${i + 1}-seen)`,
              "--move": `var(--stop-${i + 1}-move)`,
            }}
            className="absolute inset-x-0 bottom-44 px-4 motion-reduce:hidden sm:px-6 landscape:bottom-auto landscape:top-1/2 landscape:-translate-y-1/2"
          >
            <div className="mx-auto max-w-5xl">
              <div className={`on-shore max-w-sm ${stop.side}`}>
                <p className="text-balance text-4xl font-bold sm:text-5xl">{stop.value}</p>
                <p className="mt-4 text-base text-primary/85 sm:text-xl">{stop.text}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
