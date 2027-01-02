import { CHAPTERS, scrollToSectionId } from "@/lib/journey";
import { gently, onPage, scrollPageTo } from "@/lib/scroll";
import { share } from "@/lib/smooth";
import { scrollFor, whereabouts } from "./trip";

const LAST = CHAPTERS.length - 1;
/** How high the course swings to each side of the edge of the bar, in pixels, and how far the boat leans into a turn, in degrees */
export const SWING = 5;
const LEAN = 7;
/** Two places behind the point, so the server and every browser write the same number */
const short = (x: number) => Math.round(x * 100) / 100 || 0;
/** Where the boat is on the course: how far below the edge of the bar, and how it lies. Every chapter is at a turn. */
export const courseAt = (at: number) => ({
  low: short(-SWING * Math.cos(Math.PI * at)),
  lean: short(LEAN * Math.sin(Math.PI * at)),
});

/** Puts the boat where the reader is. Written straight to the styles, because it happens on every step of a scroll. */
export function putTheBoat(line: HTMLElement, at: number) {
  const { low, lean } = courseAt(at);
  line.style.setProperty("--at", `${at}`);
  line.style.setProperty("--low", `${low}px`);
  line.style.setProperty("--lean", `${lean}deg`);
}

/** Further than this the finger drags the boat. Before that it is a tap. In pixels. */
const DRAG = 4,
  /** A boat that is let go this close to a light goes in there, as a share of the way between two */
  CLOSE = 0.14;

/** The longest that a page glides to a chapter, in milliseconds */
const ON_THE_WAY = 1500;

/** The keys of a slider. One press is one chapter, because nobody wants to press five hundred times. */
function chapterFor(key: string, at: number) {
  const here = Math.floor(at + 0.01);
  if (key === "ArrowRight" || key === "ArrowUp") return Math.min(LAST, here + 1);
  // Somebody in the middle of a chapter wants to go back to its beginning first
  if (key === "ArrowLeft" || key === "ArrowDown") return Math.max(0, at - here > 0.4 ? here : here - 1);
  if (key === "Home") return 0;
  if (key === "End") return LAST;
  return undefined;
}

/**
 * The boat on the line can be dragged along the page, a tap on the line sends it there, and the arrow keys go from light to light.
 * A finger that goes up or down still scrolls. `taken` tells that the visitor has the boat now. Returns the way to let go.
 */
export function takeTheRudder(line: HTMLElement, taken: () => void) {
  let from: number | undefined,
    drags = false,
    /** The chapter the page is on its way to, after a key */
    heading: number | undefined,
    arrives: ReturnType<typeof setTimeout> | undefined;
  const arrived = () => {
    clearTimeout(arrives);
    heading = undefined;
  };
  const placeOf = (x: number) => {
    const { left, width } = line.getBoundingClientRect();
    return share((x - left) / width) * LAST;
  };
  /** To a light when it is this near, and otherwise to the very place */
  const goTo = (at: number, near: number) => {
    const light = CHAPTERS[Math.round(at)];
    if (light && Math.abs(at - Math.round(at)) <= near) scrollToSectionId(light.id);
    else scrollPageTo(onPage(scrollFor(at)), gently());
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    taken();
    arrived();
    from = e.clientX;
    drags = false;
    line.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (from === undefined) return;
    if (!drags && Math.abs(e.clientX - from) < DRAG) return;
    drags = true;
    line.dataset.held = "";
    scrollPageTo(onPage(scrollFor(placeOf(e.clientX))));
  };
  const letGo = () => {
    from = undefined;
    delete line.dataset.held;
  };
  const up = (e: PointerEvent) => {
    if (from === undefined) return;
    const at = placeOf(e.clientX);
    // A dragged boat stays where it was put, unless a light is right beside it
    if (!drags) goTo(at, 0.3);
    else if (Math.abs(at - Math.round(at)) <= CLOSE) goTo(at, CLOSE);
    letGo();
  };
  const key = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    // A quick second press counts from where the page is going, and not from where it is at this moment
    const to = chapterFor(e.key, heading ?? whereabouts()),
      light = to === undefined ? undefined : CHAPTERS[to];
    if (!light) return;
    e.preventDefault();
    taken();
    arrived();
    heading = to;
    arrives = setTimeout(arrived, ON_THE_WAY);
    scrollToSectionId(light.id);
  };
  line.addEventListener("pointerdown", down);
  line.addEventListener("pointermove", move);
  line.addEventListener("pointerup", up);
  // The browser has taken the finger for a scroll up or down
  line.addEventListener("pointercancel", letGo);
  line.addEventListener("keydown", key);
  // Somebody who scrolls has another way in mind
  window.addEventListener("wheel", arrived, { passive: true });
  window.addEventListener("touchstart", arrived, { passive: true });
  return () => {
    arrived();
    window.removeEventListener("wheel", arrived);
    window.removeEventListener("touchstart", arrived);
    line.removeEventListener("pointerdown", down);
    line.removeEventListener("pointermove", move);
    line.removeEventListener("pointerup", up);
    line.removeEventListener("pointercancel", letGo);
    line.removeEventListener("keydown", key);
  };
}
