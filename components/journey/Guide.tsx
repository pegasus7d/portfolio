"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { CHAPTERS, JOURNEY_EVENT, scrollToSectionId, type JourneyDetail } from "@/lib/journey";
import "./guide.css";

/** Quiet time at the top of the page before the trip starts by itself. Never on a phone. */
const WAIT = 7000;
const DONE = "trip-offered";
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** Where the page has to stand to show a chapter's main picture */
function stand(id: string) {
  const section = document.getElementById(id);
  if (!section) return null;
  const main = section.querySelector<HTMLElement>("[data-trip]") ?? section, r = main.getBoundingClientRect();
  const top = 80, room = window.innerHeight - top - 88;
  // Centre it if it fits; otherwise start at its top
  // A tall picture can say how much of its top may slip under the menu
  const spare = r.height > room ? Number(main.dataset.tripSkip ?? 0) : 0;
  return Math.max(0, window.scrollY + r.top - top - Math.max(0, (room - r.height) / 2) + spare);
}

/**
 * The boat that goes with you. It shows which question is being answered, and what comes next.
 * It can also sail the whole way by itself; any scroll, tap or key hands the page back at once.
 */
export default function Guide() {
  const pathname = usePathname();
  const root = useRef<HTMLElement>(null);
  const frame = useRef(0);
  const [at, setAt] = useState(0);
  const [trip, setTrip] = useState(false);
  const [arming, setArming] = useState(false);
  const [calm, setCalm] = useState(true);
  const home = pathname === "/";
  const next = CHAPTERS[at + 1];

  const stop = useCallback(() => { cancelAnimationFrame(frame.current); setTrip(false); document.documentElement.removeAttribute("data-trip-on"); }, []);

  const go = useCallback(() => {
    cancelAnimationFrame(frame.current);
    setArming(false); setTrip(true);
    document.documentElement.setAttribute("data-trip-on", "");
    // Join at the chapter that is on screen
    const here = CHAPTERS.findLastIndex((c) => (document.getElementById(c.id)?.getBoundingClientRect().top ?? Infinity) <= window.innerHeight * 0.45);
    let i = here === CHAPTERS.length - 1 ? 0 : Math.max(0, here);
    let from = window.scrollY, began = performance.now(), phase: "move" | "stay" = i === 0 && window.scrollY < 40 ? "stay" : "move", own = window.scrollY;
    const tick = (now: number) => {
      const chapter = CHAPTERS[i], t = (now - began) / 1000;
      if (phase === "move") {
        const to = stand(chapter.id);
        if (to === null) return stop();
        const k = Math.min(1, t / (i === 0 ? 1.2 : 1.7));
        own = from + (to - from) * ease(k);
        if (k >= 1) { phase = "stay"; began = now; }
      } else {
        // The opening is a flight through its own scenes; the other chapters play by themselves while we wait
        const flight = chapter.id === "intro" ? document.getElementById("intro") : null;
        if (flight) own = Math.max(0, flight.offsetHeight - window.innerHeight) * ease(Math.max(0, Math.min(1, (t - 3) / (chapter.stay - 3))));
        else { const to = stand(chapter.id); if (to !== null && Math.abs(to - own) > 1) own += (to - own) * 0.12; }
        if (t >= chapter.stay) {
          if (i === CHAPTERS.length - 1) return stop();
          i++; from = window.scrollY; phase = "move"; began = now;
        }
      }
      window.scrollTo({ top: own, behavior: "instant" });
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [stop]);

  // Which chapter is on screen, and how far the boat is along its line
  useEffect(() => {
    if (!home) return;
    let ticking = 0;
    const place = () => {
      ticking = 0;
      const line = window.innerHeight * 0.45, tops = CHAPTERS.map((c) => document.getElementById(c.id)?.getBoundingClientRect().top ?? Infinity);
      let i = 0;
      while (i < tops.length - 1 && tops[i + 1] <= line) i++;
      const span = tops[i + 1] - tops[i], end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      const part = Number.isFinite(span) && span > 0 ? Math.min(1, Math.max(0, (line - tops[i]) / span)) : 0;
      root.current?.style.setProperty("--at", String(end ? tops.length - 1 : i + part));
      setAt(end ? tops.length - 1 : i);
    };
    const later = () => { ticking ||= requestAnimationFrame(place); };
    later();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    window.addEventListener(JOURNEY_EVENT, later as (e: Event & { detail?: JourneyDetail }) => void);
    return () => { cancelAnimationFrame(ticking); window.removeEventListener("scroll", later); window.removeEventListener("resize", later); window.removeEventListener(JOURNEY_EVENT, later as (e: Event) => void); };
  }, [home]);

  // Anything the visitor does takes the page back
  useEffect(() => {
    if (!trip) return;
    const mine = (e: Event) => { if (!(e.target as Element | null)?.closest?.(".gu")) stop(); };
    const all = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    all.forEach((n) => window.addEventListener(n, mine, { passive: true }));
    document.addEventListener("visibilitychange", stop);
    return () => { all.forEach((n) => window.removeEventListener(n, mine)); document.removeEventListener("visibilitychange", stop); };
  }, [trip, stop]);
  useEffect(() => stop, [stop, pathname]);

  // The offer: at the top of the page, on a computer, if nothing has been touched yet
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const known = requestAnimationFrame(() => setCalm(still));
    let used = true;
    try { used = sessionStorage.getItem(DONE) !== null; } catch { /* private window: just do not start by itself */ }
    if (!home || still || used || window.scrollY > 8 || window.location.hash || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => cancelAnimationFrame(known);
    const all = ["wheel", "touchstart", "pointerdown", "keydown", "scroll", "pointermove"] as const;
    let moved = 0;
    const off = () => { clearTimeout(timer); setArming(false); all.forEach((n) => window.removeEventListener(n, touched)); try { sessionStorage.setItem(DONE, "1"); } catch { /* nothing to remember */ } };
    // Steering the light with the mouse counts as playing, a nudged mouse does not
    const touched = (e: Event) => { if (e.type === "pointermove" && ++moved < 12) return; off(); };
    const show = setTimeout(() => setArming(true), 600);
    const timer = setTimeout(() => { off(); go(); }, WAIT);
    all.forEach((n) => window.addEventListener(n, touched, { passive: true }));
    return () => { cancelAnimationFrame(known); clearTimeout(show); clearTimeout(timer); all.forEach((n) => window.removeEventListener(n, touched)); };
  }, [home, go]);

  if (!home) return null;
  return (
    <aside ref={root} className="gu" aria-label="Your guide through this page" data-trip-on={trip || undefined} data-arming={arming || undefined} style={{ "--n": CHAPTERS.length } as CSSProperties}>
      <div className="gu-line" aria-hidden="true">
        <i className="gu-done" />
        {CHAPTERS.map((c, i) => <i key={c.id} className="gu-stop" data-past={i <= at || undefined} style={{ "--i": i } as CSSProperties} />)}
        <span className="gu-boat"><svg width="32" height="24" viewBox="0 0 32 24"><path d="M4 14h24l-4 7H8z" fill="#c9503f" /><path d="M9 7h8v7H9z" fill="#f4ecdb" /><path d="M11 9h4v3h-4z" fill="#ffd79a" /><path d="M20 3v11M20 4l6 8h-6z" stroke="#f4ecdb" strokeWidth="1.4" fill="#f4ecdb" strokeLinejoin="round" /></svg></span>
      </div>
      {!calm && (
        <button type="button" className="gu-trip" onClick={trip ? stop : go}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">{trip ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4 2.5v11l9.5-5.5z" />}</svg>
          <span>{trip ? "Stop" : at === 0 ? "Take the one-minute trip" : "Sail on for me"}</span>
        </button>
      )}
      {trip ? <p key={at} aria-live="polite">{CHAPTERS[at].say}</p>
        : next ? <button type="button" className="gu-next" onClick={() => scrollToSectionId(next.id)}><small>Next</small><b key={next.id}>{next.question}</b><span aria-hidden="true">&darr;</span></button>
        : <button type="button" className="gu-next" onClick={() => window.scrollTo({ top: 0, behavior: calm ? "instant" : "smooth" })}><small>The end</small><b>Back to the start</b><span aria-hidden="true">&uarr;</span></button>}
    </aside>
  );
}
