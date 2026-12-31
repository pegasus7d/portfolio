/**
 * Single-page guided flow: section order, questions, and the pace of the guided trip.
 */

export type JourneyStepId =
  | "intro"
  | "about"
  | "projects"
  | "skills"
  | "graph"
  | "contact";

/**
 * The page as one night at sea. Each chapter answers one question and leads to the next.
 * `say` is read out on the guided trip, and `stay` is how many seconds the trip waits there.
 */
export const CHAPTERS: { id: JourneyStepId; hour: string; question: string; say: string; stay: number }[] = [
  { id: "intro", hour: "Dusk", question: "Who is this?", say: "I build AI systems, and the backend behind them.", stay: 18 },
  { id: "about", hour: "Night", question: "Where have I worked?", say: "Two internships during my degree, then Cimba.ai.", stay: 9 },
  { id: "projects", hour: "Midnight", question: "What have I built?", say: "Three projects to remember.", stay: 13.5 },
  { id: "skills", hour: "In harbour", question: "Can I do the job you have?", say: "Pick a role, and the best projects come in.", stay: 8 },
  { id: "graph", hour: "Rough weather", question: "What if things go wrong?", say: "Good systems are ready for a bad day.", stay: 10 },
  { id: "contact", hour: "Sunrise", question: "Shall we talk?", say: "That is the trip. I would love to chat.", stay: 3 },
];

/** Sections the menu and the address follow */
export const SCROLL_SPY_IDS: JourneyStepId[] = CHAPTERS.map((c) => c.id);

export type JourneyDetail = {
  activeId: JourneyStepId | "";
  progress: number;
};

export const JOURNEY_EVENT = "portfolio:journey";

export function dispatchJourney(detail: JourneyDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<JourneyDetail>(JOURNEY_EVENT, { detail }),
  );
}

export function scrollToSectionId(
  id: JourneyStepId,
  behavior: ScrollBehavior = "smooth",
) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior, block: "start" });
  settleOn(id);
}

let settling: (() => void) | null = null;
/** True while a jump to a section is still finding its place */
export const isSettling = () => settling !== null;

/**
 * Demos above a section load late and push it down. For a few seconds after a jump, keep
 * the section where it was asked for, until the page is still or the visitor takes over.
 */
export function settleOn(id: string) {
  settling?.();
  if (!document.getElementById(id)) return;
  let quiet: ReturnType<typeof setTimeout> | undefined;
  const fix = () => {
    // Asked again each time: a placeholder may have been replaced by the real section
    const el = document.getElementById(id);
    if (!el) return;
    // Where a jump stops: below the menu bar, by scroll-padding-top in globals.css
    const off = el.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop || "0");
    if (Math.abs(off) > 4) el.scrollIntoView({ behavior: "instant", block: "start" });
  };
  // Wait for a smooth scroll to finish before correcting it
  const later = () => { clearTimeout(quiet); quiet = setTimeout(fix, 160); };
  const grown = new ResizeObserver(later);
  const taken = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
  const stop = () => {
    clearTimeout(quiet); clearTimeout(end); grown.disconnect();
    window.removeEventListener("scroll", later);
    taken.forEach((t) => window.removeEventListener(t, stop));
    settling = null;
  };
  const end = setTimeout(stop, 4000);
  settling = stop;
  grown.observe(document.body);
  window.addEventListener("scroll", later, { passive: true });
  taken.forEach((t) => window.addEventListener(t, stop, { passive: true }));
}
