"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { JOURNEY_STEPS, JOURNEY_EVENT, scrollToSectionId, type JourneyDetail, type JourneyStepId } from "@/lib/journey";
import "./rail.css";

/** The way down the page, drawn as a rope with a lamp on it. Home page only. */
export default function JourneyRail() {
  const pathname = usePathname();
  const rail = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<JourneyStepId | "">("");

  useEffect(() => {
    if (pathname !== "/") return;
    const onJourney = (e: Event) => {
      const d = (e as CustomEvent<JourneyDetail>).detail;
      if (d?.activeId !== undefined) setActiveId(d.activeId);
    };
    // The lamp sits between two names in step with how far you are between those two sections
    let frame = 0;
    const place = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      const tops = JOURNEY_STEPS.map((s) => document.getElementById(s.id)?.getBoundingClientRect().top ?? Infinity);
      let i = 0;
      while (i < tops.length - 1 && tops[i + 1] <= line) i++;
      const span = tops[i + 1] - tops[i];
      const part = Number.isFinite(span) && span > 0 ? Math.min(1, Math.max(0, (line - tops[i]) / span)) : 0;
      const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      rail.current?.style.setProperty("--at", String(end ? tops.length - 1 : i + part));
    };
    const onScroll = () => { frame ||= requestAnimationFrame(place); };
    place();
    window.addEventListener(JOURNEY_EVENT, onJourney as EventListener);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(JOURNEY_EVENT, onJourney as EventListener);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  if (pathname !== "/") return null;
  return (
    <nav ref={rail} className="jr" aria-label="On-page sections" style={{ "--n": JOURNEY_STEPS.length } as React.CSSProperties}>
      <i className="jr-rope" aria-hidden="true" />
      <i className="jr-lamp" aria-hidden="true" />
      <ul>
        {JOURNEY_STEPS.map((step) => (
          <li key={step.id}>
            <button type="button" aria-current={activeId === step.id ? "location" : undefined} onClick={() => scrollToSectionId(step.id)}>
              <span>{step.navLabel}</span><i aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
