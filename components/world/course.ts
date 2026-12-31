import { CHAPTERS } from "@/lib/journey";

/**
 * The course of the night: which chapter the world shows at each place of the scroll. Whole numbers are a rest,
 * the fractions in between are the way there. The same place on the page always gives the same answer.
 */
export const MAP = 0, MIDNIGHT = 1, HARBOUR = 2, STORM = 3, SUNRISE = 4;

const byId = (id: string) => document.getElementById(id);
/** Each chapter marks its main picture with data-trip, for the guided trip. The world stays with the same thing. */
const main = (id: string) => byId(id)?.querySelector<HTMLElement>("[data-trip]") ?? byId(id);

export function plotCourse() {
  /** Per leg: where on the page the world leaves one rest, and where it reaches the next */
  let legs: [number, number][] = [], last = 0;
  const measure = () => {
    const high = window.innerHeight, page = window.scrollY;
    const top = (el: HTMLElement | null) => (el ? el.getBoundingClientRect().top + page : Infinity);
    const end = (el: HTMLElement | null) => (el ? el.getBoundingClientRect().bottom + page : Infinity);
    last = document.documentElement.scrollHeight - high;
    const chart = document.querySelector<HTMLElement>("[data-landing]")?.parentElement ?? null;
    const stage = document.querySelector<HTMLElement>("[data-stage]");
    legs = [
      [end(chart) - high * 0.4, top(byId("projects")) - high * 0.4],
      [end(main("projects")) - high * 0.5, top(byId("skills")) - high * 0.25],
      [end(stage) - high * 0.3, top(byId("graph")) - high * 0.3],
      [end(main("graph")) - high * 0.6, top(byId("contact")) - high * 0.1],
    ];
    // On a very tall screen two rests can overlap. The way between them still needs some room.
    legs.forEach((leg, i) => { leg[0] = Math.max(leg[0], legs[i - 1]?.[1] ?? 0); leg[1] = Math.max(leg[1], leg[0] + high * 0.3); });
  };
  // Demos open, load late and change height, so every change of the page is measured again
  const grown = new ResizeObserver(measure);
  grown.observe(document.body);
  window.addEventListener("resize", measure);
  measure();
  return {
    place() {
      const y = window.scrollY;
      let at = 0;
      for (const [from, to] of legs) at += Math.min(1, Math.max(0, (y - from) / (to - from)));
      return at;
    },
    /** How far the foot of the page has come in, 0 to 1 */
    tail: () => Math.min(1, Math.max(0, 1 - (last - window.scrollY) / 260)),
    stop() { grown.disconnect(); window.removeEventListener("resize", measure); },
  };
}

/**
 * Without the world the chapters stand closer together, so the page gets shorter. Whoever is reading further down
 * keeps the same chapter in the same place while that happens.
 */
export function keepPlace(change: () => void) {
  const line = window.innerHeight * 0.45, here = window.scrollY > 0 ? CHAPTERS.map((c) => byId(c.id)).findLast((el) => el && el.getBoundingClientRect().top <= line) : null;
  const before = here?.getBoundingClientRect().top ?? 0;
  change();
  // Right after React has put the new page there, and before anyone sees it
  if (here) queueMicrotask(() => { const off = here.getBoundingClientRect().top - before; if (Math.abs(off) > 1) window.scrollBy({ top: off, behavior: "instant" }); });
}
