"use client";

import Highlights from "@/components/play/Highlights";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { gsap, whenMotionAllowed } from "@/lib/gsap";

const LighthouseScene = dynamic(() => import("@/components/lighthouse/LighthouseScene"), { ssr: false });

const RESULTS = [
  { value: "8 s → 0.1 s", label: "to open a month of questions" },
  { value: "28", label: "integrations" },
  { value: "719", label: "commits at Cimba.ai" },
];

/** One per stop on the flight. The lighthouse changes sides each time, and so do the words. */
const STOPS = [
  { value: "8 s → 0.1 s", text: "to open a month of questions at Cimba.ai, measured on my own computer.", side: "md:ml-auto" },
  { value: "28 integrations", text: "so one question can reach a company's ads, sales and finance.", side: "" },
  { value: "719 commits", text: "at Cimba.ai since May 2025, across the product, the backend and the AI agents.", side: "md:ml-auto" },
];

/** The share of the scroll for the three results. The rest is the climb, until the sea is a map. */
const RESULTS_END = 0.64;

/** Scrolling flies the camera from the sea up to the lamp, stopping at each result, then high above the island. */
export default function Hero() {
  const section = useRef<HTMLElement>(null);
  const flight = useRef(0);
  const stage = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = section.current;
    if (!el) return;
    return whenMotionAllowed(el, () => {
      const camera = { at: 0 };
      const stops = gsap.utils.toArray<HTMLElement>("[data-stop]");
      gsap.set(stops, { autoAlpha: 0, y: 32 });
      const story = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.6 },
      });
      const steer = () => void (flight.current = camera.at);
      story.to(camera, { at: STOPS.length / (STOPS.length + 1), duration: RESULTS_END, onUpdate: steer }, 0);
      story.to(camera, { at: 1, duration: 0.86 - RESULTS_END, onUpdate: steer }, RESULTS_END + 0.02);
      story.to("[data-ends]", { autoAlpha: 0, duration: 0.06 }, RESULTS_END + 0.04);
      story.fromTo("[data-dusk]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12 }, RESULTS_END + 0.06);
      // Keeps the full length, so the map has settled before it scrolls away
      story.to({}, { duration: 0.12 }, 0.88);
      story.to("[data-intro]", { autoAlpha: 0, y: -48, duration: 0.07 }, 0.05);
      stops.forEach((stop, i) => {
        const at = ((i + 1) / STOPS.length) * RESULTS_END;
        story.to(stop, { autoAlpha: 1, y: 0, duration: 0.04 }, at - 0.065);
        story.to(stop, { autoAlpha: 0, y: -32, duration: 0.035 }, at + 0.04);
      });
      return () => void (flight.current = 0);
    });
  }, []);

  return (
    <section id="intro" ref={section} className="relative -mt-16 h-[480svh] motion-reduce:h-auto">
      <div ref={stage} className="sticky top-0 flex h-[100svh] flex-col overflow-hidden px-4 pt-28 sm:px-6 motion-reduce:relative md:justify-center md:pt-16">
        <div className="night world-end absolute inset-0" aria-hidden="true" />
        <LighthouseScene flight={flight} />
        {/* The flat picture cannot climb, so it goes dark before the map comes. The 3D scene does not need this. */}
        <div data-dusk className="dusk world-end invisible absolute inset-0 bg-background" aria-hidden="true" />
        <div
          data-ends
          className="world-end absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-background via-background/50 to-transparent md:h-40 md:via-transparent"
          aria-hidden="true"
        />

        <div data-intro className="relative mx-auto w-full max-w-5xl">
          <h1
            className="rise beam-text w-fit text-5xl font-bold lg:text-[6rem] lg:leading-[6.5rem]"
            style={{ "--rise-from": "16px" } as CSSProperties}
          >
            Debayan
            <br />
            Biswas
          </h1>
          <p
            className="rise mt-4 max-w-md text-base text-foreground/85 sm:text-xl"
            style={{ "--rise-delay": "100ms" } as CSSProperties}
          >
            Backend engineer specialized in AI systems and integrations.
          </p>
          <div className="rise mt-8 flex flex-wrap gap-4" style={{ "--rise-delay": "180ms" } as CSSProperties}>
            <Link href="/#projects" className="btn-primary">
              View projects
            </Link>
            <Link href="/#contact" className="btn-secondary">
              Contact
            </Link>
          </div>
          {/* The flight shows these one at a time; without it, they are listed here */}
          <dl className="rise mt-12 hidden gap-6 motion-reduce:flex sm:gap-12" style={{ "--rise-delay": "240ms" } as CSSProperties}>
            {RESULTS.map((r) => (
              <div key={r.label} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-xs text-foreground/90 sm:text-sm">{r.label}</dt>
                <dd className="whitespace-nowrap text-base font-semibold sm:text-xl">{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Highlights stage={stage} />

        <p data-intro className="steer-hint absolute inset-x-0 bottom-40 sm:bottom-28 text-center text-sm text-foreground/80" aria-hidden="true">
          <span className="pointer-coarse:hidden">Point the light at a star to see what I achieved</span>
          <span className="hidden pointer-coarse:inline">Tap a star to see what I achieved</span>
        </p>

        {STOPS.map((stop) => (
          <div
            key={stop.value}
            data-stop
            className="invisible absolute inset-x-0 bottom-44 px-4 motion-reduce:hidden sm:px-6 md:bottom-auto md:top-1/2 md:-translate-y-1/2"
          >
            <div className="mx-auto max-w-5xl">
              <div className={`max-w-sm ${stop.side}`}>
                <p className="text-balance text-4xl font-bold sm:text-5xl">{stop.value}</p>
                <p className="mt-4 text-base text-foreground/85 sm:text-xl">{stop.text}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
