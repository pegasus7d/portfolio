import { holds } from "@/lib/invariant";
import { CHAPTERS, type JourneyStepId } from "@/lib/journey";

/** Set on <html> while the trip runs, so parts that play by themselves can keep pace */
export const ON_TRIP = "data-trip-on";
export const onTrip = () => document.documentElement.hasAttribute(ON_TRIP);

/** The part of the screen that decides which chapter you are in */
const LINE = 0.45, MENU = 80, DOCK = 88;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const top = (id: JourneyStepId) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;

/** Where along the chapters the reader is: 2.5 is half way from the third to the fourth */
export function whereabouts() {
  const line = window.innerHeight * LINE, tops = CHAPTERS.map((c) => top(c.id)), last = tops.length - 1;
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) return last;
  const i = Math.max(0, tops.findLastIndex((t) => t <= line));
  const span = i < last ? tops[i + 1] - tops[i] : 0;
  return i + (Number.isFinite(span) && span > 0 ? Math.min(0.999, Math.max(0, (line - tops[i]) / span)) : 0);
}

/** Where the page has to stand to show a chapter's main picture */
function stand(id: JourneyStepId) {
  const section = document.getElementById(id);
  if (!section) return null;
  const main = section.querySelector<HTMLElement>("[data-trip]") ?? section, r = main.getBoundingClientRect(), room = window.innerHeight - MENU - DOCK;
  // Centre it if it fits. A taller one starts at its top, and may say how much of that can slip under the menu.
  const spare = r.height > room ? Number(main.dataset.tripSkip ?? 0) : 0;
  return Math.max(0, window.scrollY + r.top - MENU - Math.max(0, (room - r.height) / 2) + spare);
}

/**
 * Sails down the page chapter by chapter. Any scroll, tap or key outside the guide ends it at once.
 * Returns the way to stop it; `onEnd` is called however it ends.
 */
export function startTrip(onEnd: () => void) {
  const lost = CHAPTERS.filter((c) => !document.getElementById(c.id)).map((c) => c.id);
  holds(!lost.length, `The trip stops half way: no section has the id ${lost} from lib/journey.ts`);
  const here = Math.floor(whereabouts());
  let i = here === CHAPTERS.length - 1 ? 0 : here;
  let from = window.scrollY, own = from, began = performance.now(), moving = i > 0 || from > 40, frame = 0;
  const inputs = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

  const stop = () => {
    cancelAnimationFrame(frame);
    document.documentElement.removeAttribute(ON_TRIP);
    inputs.forEach((n) => window.removeEventListener(n, taken));
    document.removeEventListener("visibilitychange", stop);
    onEnd();
  };
  // Pressing the guide's own buttons is not a way out. A scroll, or any other key, is, also while still on a button.
  const presses = (e: Event) => e.type !== "wheel" && !(e instanceof KeyboardEvent && !["Enter", " ", "Tab", "Shift"].includes(e.key));
  const taken = (e: Event) => { if (!(presses(e) && e.target instanceof Element && e.target.closest(".gu"))) stop(); };
  const tick = (now: number) => {
    const chapter = CHAPTERS[i], t = (now - began) / 1000, to = stand(chapter.id);
    if (to === null) { stop(); return; }
    if (moving) {
      const k = Math.min(1, t / 1.7);
      own = from + ((i === 0 ? 0 : to) - from) * ease(k);
      if (k === 1) { moving = false; began = now; }
    } else {
      // The opening is a flight through its own scenes; the other chapters play by themselves while we wait
      const flight = i === 0 ? document.getElementById(chapter.id) : null;
      if (flight) own = Math.max(0, flight.offsetHeight - window.innerHeight) * ease(Math.max(0, Math.min(1, (t - 3) / (chapter.stay - 3))));
      else if (Math.abs(to - own) > 1) own += (to - own) * 0.12;
      if (t >= chapter.stay) {
        if (i === CHAPTERS.length - 1) { stop(); return; }
        i++; from = window.scrollY; moving = true; began = now;
      }
    }
    window.scrollTo({ top: own, behavior: "instant" });
    frame = requestAnimationFrame(tick);
  };
  document.documentElement.setAttribute(ON_TRIP, "");
  inputs.forEach((n) => window.addEventListener(n, taken, { passive: true }));
  document.addEventListener("visibilitychange", stop);
  frame = requestAnimationFrame(tick);
  return stop;
}

const OFFERED = "trip-offered";
/** Quiet time at the top of the page before the trip starts by itself */
const WAIT = 7000;

/**
 * Offers the trip once per visit: at the top of the page, on a computer, after a quiet moment.
 * Moving the mouse starts the wait again; scrolling, clicking or typing means no thank you.
 * Never on a phone, where moving the page by itself confuses people most.
 */
export function offerTrip(onArm: (armed: boolean) => void, onStart: () => void) {
  let known = true;
  try { known = sessionStorage.getItem(OFFERED) !== null; } catch { /* private window: just do not start by itself */ }
  if (known || window.scrollY > 8 || window.location.hash || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => undefined;
  const inputs = ["wheel", "touchstart", "pointerdown", "keydown", "scroll", "pointermove"] as const;
  let at: { x: number; y: number } | null = null, show: ReturnType<typeof setTimeout> | undefined, go: ReturnType<typeof setTimeout> | undefined;
  const off = () => { clearTimeout(show); clearTimeout(go); inputs.forEach((n) => window.removeEventListener(n, touched)); };
  const done = () => { off(); onArm(false); try { sessionStorage.setItem(OFFERED, "1"); } catch { /* nothing to remember */ } };
  const wait = () => {
    clearTimeout(show); clearTimeout(go);
    onArm(false);
    show = setTimeout(() => onArm(true), 600);
    go = setTimeout(() => { done(); onStart(); }, WAIT);
  };
  const touched = (e: Event) => {
    // A browser may send a scroll event at the very top while the page is still loading
    if (e.type === "scroll" && window.scrollY <= 8) return;
    if (!(e instanceof PointerEvent) || e.type !== "pointermove") { done(); return; }
    // It also says "moved" for a mouse lying still, when the page moves under it. Only distance counts.
    const far = !at || Math.hypot(e.clientX - at.x, e.clientY - at.y) > 24, first = !at;
    if (!far) return;
    at = { x: e.clientX, y: e.clientY };
    if (!first) wait();
  };
  wait();
  inputs.forEach((n) => window.addEventListener(n, touched, { passive: true }));
  return off;
}
