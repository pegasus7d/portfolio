import { itemAt } from "@/lib/list";
import { holds } from "@/lib/invariant";
import { CHAPTERS, restOf } from "@/lib/journey";
import type { JourneyStepId } from "@/lib/journey";
import { scrollPageTo } from "@/lib/scroll";
import { nearer, share, slowEnds } from "@/lib/smooth";
import { RESULTS, middleOf, pacing } from "@/components/lighthouse/results";

/** Set on <html> while the trip runs, so parts that play by themselves can keep pace */
const ON_TRIP = "data-trip-on";
export const onTrip = () => document.documentElement.hasAttribute(ON_TRIP);

/** The part of the screen that decides which chapter you are in */
const LINE = 0.45;
const top = (id: JourneyStepId) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;

/** Where along the chapters the reader is: 2.5 is half way from the third to the fourth */
export function whereabouts() {
  const line = window.innerHeight * LINE,
    tops = CHAPTERS.map((c) => top(c.id)),
    last = tops.length - 1;
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) return last;
  const i = Math.max(
    0,
    tops.findLastIndex((t) => t <= line),
  );
  const here = tops[i] ?? 0,
    span = (tops[i + 1] ?? here) - here;
  return i + (Number.isFinite(span) && span > 0 ? Math.min(0.999, Math.max(0, (line - here) / span)) : 0);
}

/**
 * How far on the card of a chapter stands whole, together with the buttons that change it. On a wide screen it is
 * there from the start, and this is 0. On a phone the first half of the wait shows the picture, the second half the card.
 */
function toCard(id: JourneyStepId) {
  const card = document.getElementById(id)?.querySelector("[data-rest]"),
    at = restOf(id);
  if (!card || at === null) return 0;
  const bar = document.querySelector(".gu")?.getBoundingClientRect().top ?? 0,
    foot = bar > window.innerHeight / 2 ? bar : window.innerHeight;
  const { top, bottom } = card.getBoundingClientRect(),
    before = card.previousElementSibling,
    buttons = before?.role === "group" ? before.clientHeight + 16 : 0;
  const first = top + window.scrollY - at,
    menu = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  return first + bottom - top <= foot ? 0 : Math.max(0, first - buttons - menu);
}

/** The opening, in shares of its scroll per second: slow at first and at each result, quicker in between */
function pace(at: number) {
  const { first, read } = pacing();
  if (at < first.stay) return 0.024;
  for (let i = 1; i <= RESULTS; i++) if (at > middleOf(i) - read.before && at < middleOf(i) + read.after) return 0.052;
  return 0.12;
}

/**
 * Sails down the page chapter by chapter. Any scroll, tap or key outside the guide ends it at once.
 * Returns the way to stop it; `onEnd` is called however it ends.
 */
export function startTrip(onEnd: () => void) {
  const lost = CHAPTERS.map((c) => c.id).filter((id) => !document.getElementById(id));
  holds(!lost.length, `The trip stops half way: no section has the id ${lost} from lib/journey.ts`);
  const found = Math.floor(whereabouts()),
    end = CHAPTERS.length - 1,
    rest = restOf(itemAt(CHAPTERS, found).id) ?? 0;
  // Someone who has already arrived at a chapter wants to go on, not to wait there. At the end the trip begins again.
  let i = found === end ? 0 : found > 0 && window.scrollY > rest - window.innerHeight * 0.1 ? found + 1 : found;
  let from = window.scrollY,
    own = from,
    began = performance.now(),
    last = began,
    speed = 0,
    moving = i > 0 || found === end,
    frame = 0;
  // A click can come alone: a screen reader presses a button without a finger or a key
  const inputs = ["wheel", "touchstart", "pointerdown", "keydown", "click"] as const;

  const stop = () => {
    cancelAnimationFrame(frame);
    document.documentElement.removeAttribute(ON_TRIP);
    inputs.forEach((n) => window.removeEventListener(n, taken));
    document.removeEventListener("visibilitychange", stop);
    onEnd();
  };
  // Pressing the guide's own buttons is not a way out. A scroll, or any other key, is, also while still on a button.
  const presses = (e: Event) =>
    e.type !== "wheel" && !(e instanceof KeyboardEvent && !["Enter", " ", "Tab", "Shift"].includes(e.key));
  // Asked from the path of the event: by the time it arrives here, React may have replaced the words that were pressed
  const inGuide = (e: Event) => e.composedPath().some((n) => n instanceof Element && n.matches(".gu"));
  const taken = (e: Event) => {
    if (!(presses(e) && inGuide(e))) stop();
  };
  const tick = (now: number) => {
    const chapter = itemAt(CHAPTERS, i),
      t = (now - began) / 1000,
      step = Math.min(0.1, Math.max(0, now - last) / 1000),
      to = restOf(chapter.id);
    last = now;
    if (to === null) {
      stop();
      return;
    }
    const next = () => {
      if (i === end) {
        stop();
        return false;
      }
      i++;
      from = own;
      moving = true;
      began = now;
      speed = 0;
      return true;
    };
    if (moving) {
      // A longer way takes a little longer, so the world behind has time to sail there
      const k = Math.min(1, t / Math.min(3, Math.max(1.6, Math.abs(to - from) / window.innerHeight)));
      own = from + (to - from) * slowEnds(k);
      if (k === 1) {
        moving = false;
        began = now;
      }
    } else if (i === 0) {
      // The opening is a flight through its own scenes. It sets off at once; the time to read comes from going slowly.
      const flight = document.getElementById(chapter.id),
        way = flight ? flight.offsetHeight - window.innerHeight : 0,
        at = way > 0 ? own / way : 1;
      speed = nearer(speed, pace(at), 9, step);
      own += way * speed * step;
      if (at >= 1) next();
    } else {
      // The parts of a chapter play by themselves while we are there
      const goal = to + toCard(chapter.id) * slowEnds(share((t - chapter.stay * 0.4) / 1.4));
      own = nearer(own, goal, 8, step);
      if (t >= chapter.stay && !next()) return;
    }
    scrollPageTo(own);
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
const WAIT = 7000,
  /** Only after this does the button begin to fill, so a mouse that rests for a moment starts nothing */
  STILL = 600;
/** How long the button fills, until the trip starts. guide.css draws it in the same time. */
export const FILLS = WAIT - STILL;

/**
 * Offers the trip once per visit: at the top of the page, on a computer, after a quiet moment.
 * Moving the mouse starts the wait again; scrolling, clicking or typing means no thank you.
 * Never on a phone, where moving the page by itself confuses people most.
 */
export function offerTrip(onArm: (armed: boolean) => void, onStart: () => void) {
  let known = true;
  try {
    known = sessionStorage.getItem(OFFERED) !== null;
  } catch {
    /* private window: just do not start by itself */
  }
  if (
    known ||
    window.scrollY > 8 ||
    window.location.hash ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches
  )
    return () => undefined;
  const inputs = ["wheel", "touchstart", "pointerdown", "keydown", "click", "scroll", "pointermove"] as const;
  let at: { x: number; y: number } | null = null,
    show: ReturnType<typeof setTimeout> | undefined,
    go: ReturnType<typeof setTimeout> | undefined;
  const off = () => {
    clearTimeout(show);
    clearTimeout(go);
    inputs.forEach((n) => window.removeEventListener(n, touched));
  };
  const done = () => {
    off();
    onArm(false);
    try {
      sessionStorage.setItem(OFFERED, "1");
    } catch {
      /* nothing to remember */
    }
  };
  const wait = () => {
    clearTimeout(show);
    clearTimeout(go);
    onArm(false);
    show = setTimeout(() => onArm(true), STILL);
    go = setTimeout(() => {
      done();
      onStart();
    }, WAIT);
  };
  const touched = (e: Event) => {
    // A browser may send a scroll event at the very top while the page is still loading
    if (e.type === "scroll" && window.scrollY <= 8) return;
    if (!(e instanceof PointerEvent) || e.type !== "pointermove") {
      done();
      return;
    }
    // It also says "moved" for a mouse lying still, when the page moves under it. Only distance counts.
    const far = !at || Math.hypot(e.clientX - at.x, e.clientY - at.y) > 24,
      first = !at;
    if (!far) return;
    at = { x: e.clientX, y: e.clientY };
    if (!first) wait();
  };
  wait();
  inputs.forEach((n) => window.addEventListener(n, touched, { passive: true }));
  return off;
}
