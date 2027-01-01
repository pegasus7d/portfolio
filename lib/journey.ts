import type { Filled } from "./list";
import { gently, onPage, scrollPageBy, scrollToPart } from "./scroll";

/**
 * Single-page guided flow: section order, questions, and the pace of the guided trip.
 */

export type JourneyStepId = "intro" | "about" | "projects" | "skills" | "graph" | "contact";

/**
 * The page as one night at sea. Each chapter answers one question and leads to the next.
 * `say` is read out on the guided trip, and `stay` is how many seconds the trip spends there. The opening has
 * no fixed time: trip.ts sails through it.
 */
export const CHAPTERS: Filled<{ id: JourneyStepId; hour: string; question: string; say: string; stay: number }> = [
  {
    id: "intro",
    hour: "Dusk",
    question: "Who is this?",
    say: "I build AI systems, and the backend behind them.",
    stay: 0,
  },
  {
    id: "about",
    hour: "Night",
    question: "Where have I worked?",
    say: "Two internships during my degree, then Cimba.ai.",
    stay: 9,
  },
  { id: "projects", hour: "Midnight", question: "What have I built?", say: "My three best projects.", stay: 13.5 },
  {
    id: "skills",
    hour: "In harbour",
    question: "Can I do the job you have?",
    say: "Pick a role, and the best projects come in.",
    stay: 7,
  },
  {
    id: "graph",
    hour: "Rough weather",
    question: "What if things go wrong?",
    say: "Pick a system, and see what it does when something fails.",
    stay: 10,
  },
  {
    id: "contact",
    hour: "Sunrise",
    question: "Shall we talk?",
    say: "That is the trip. I would love to chat.",
    stay: 3,
  },
];

/** Sections the menu and the address follow */
export const SCROLL_SPY_IDS: JourneyStepId[] = CHAPTERS.map((c) => c.id);

export interface JourneyDetail {
  activeId: JourneyStepId | "";
  progress: number;
}

export const JOURNEY_EVENT = "portfolio:journey";

export function dispatchJourney(detail: JourneyDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<JourneyDetail>(JOURNEY_EVENT, { detail }));
}

/** For a button that leads to a section. A link does this by itself. */
export function scrollToSectionId(id: JourneyStepId) {
  const el = document.getElementById(id);
  if (!el) return;
  scrollToPart(el, gently());
  // A link writes the address by itself, a button does not
  window.history.replaceState(window.history.state, "", `/${window.location.search}#${id}`);
  settleOn(id);
}

/** How far a section is from where a jump puts it: below the menu bar, by scroll-padding-top in globals.css */
const offBy = (el: Element) =>
  el.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop || "0");
/** Where the page stands when a chapter has been reached. Links, the Next button and the trip all end here. */
export function restOf(id: string) {
  const el = document.getElementById(id);
  return el ? onPage(window.scrollY + offBy(el)) : null;
}

/** The chapter the reader is in: the last one whose top is above the middle of the screen */
export const chapterHere = () =>
  CHAPTERS.findLast(({ id }) => {
    const el = document.getElementById(id);
    return el && el.getBoundingClientRect().top <= window.innerHeight * 0.45;
  });
/** Where the reader stands: a chapter, and how many pixels past its beginning. Parts above it that load late do not change this. */
export interface Place {
  id: JourneyStepId;
  past: number;
}
/** The place of the reader right now */
export function placeNow(): Place | null {
  const here = chapterHere(),
    el = here && document.getElementById(here.id);
  return here && el ? { id: here.id, past: -Math.round(offBy(el)) } : null;
}

let settling: (() => void) | null = null;
/** True while a jump to a section is still finding its place */
export const isSettling = () => settling !== null;

/**
 * Demos above a section load late and push it down. For a few seconds after a jump, keep
 * the section where it was asked for, until the page is still or the visitor takes over. A screen reader, the search
 * of the browser or a dragged scrollbar can move the page without a wheel, a touch or a key. That shows in another way:
 * the page has arrived, then it moves, and the section has not.
 * With `past` it is not a jump but a return: the page goes at once to that many pixels past the beginning of the section.
 */
export function settleOn(id: string, past?: number) {
  settling?.();
  if (!document.getElementById(id)) return;
  const back = past !== undefined,
    root = document.documentElement;
  let quiet: ReturnType<typeof setTimeout> | undefined, arrived: number | undefined;
  const fix = () => {
    // Asked again each time: a placeholder may have been replaced by the real section
    const el = document.getElementById(id),
      off = el ? offBy(el) + (past ?? 0) : 0;
    if (Math.abs(off) > (back ? 1 : 4)) scrollPageBy(off);
  };
  // Wait for a smooth scroll to finish before correcting it. A return does not glide: the browser may still go to the
  // section in the address by itself, and that is put right before anyone sees it.
  const later = () => {
    if (back) {
      fix();
      return;
    }
    clearTimeout(quiet);
    quiet = setTimeout(fix, 160);
  };
  const moved = () => {
    const rest = restOf(id);
    if (!back && rest !== null) {
      if (Math.abs(window.scrollY - rest) <= 4) arrived = rest;
      else if (arrived !== undefined && Math.abs(rest - arrived) < 1) {
        stop();
        return;
      }
    }
    later();
  };
  if (back) root.style.scrollBehavior = "auto";
  const grown = new ResizeObserver(later);
  // popstate: Back, on the same page. Then this jump is over
  const taken = ["wheel", "touchstart", "pointerdown", "keydown", "popstate"] as const;
  const stop = () => {
    clearTimeout(quiet);
    clearTimeout(end);
    grown.disconnect();
    window.removeEventListener("scroll", moved);
    taken.forEach((t) => window.removeEventListener(t, stop));
    if (back) root.style.scrollBehavior = "";
    settling = null;
  };
  const end = setTimeout(stop, 4000);
  settling = stop;
  if (back) fix();
  else moved();
  grown.observe(document.body);
  window.addEventListener("scroll", moved, { passive: true });
  taken.forEach((t) => window.addEventListener(t, stop, { passive: true }));
}
