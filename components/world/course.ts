import { chapterHere } from "@/lib/journey";
import { share } from "@/lib/smooth";
import { scrollPageBy } from "@/lib/scroll";

/**
 * The course of the night: which chapter the world shows at each place of the scroll. Whole numbers are a rest,
 * the fractions in between are the way there. The same place on the page always gives the same answer.
 */
export const MAP = 0,
  MIDNIGHT = 1,
  HARBOUR = 2,
  STORM = 3,
  SUNRISE = 4;

/** A part of the screen in shares of it: its middle, its width and its height */
export interface Room {
  x: number;
  y: number;
  wide: number;
  high: number;
}
/** The free part of the picture in each chapter at this moment, for the camera. Measured from the [data-view] elements. */
export const rooms: (Room | undefined)[] = [];
/** The camera may still be slowing down until a title is this far from the top: a share of the screen, but always above the place where links stop */
const ARRIVED = 0.3,
  LINKS_STOP = 104;
/** The sections behind each number above, in the same order */
const SECTIONS = ["about", "projects", "skills", "graph", "contact"];

const byId = (id: string) => document.getElementById(id);
/** Each chapter marks its main picture with data-trip, for the guided trip. The world stays with the same thing. */
const main = (id: string) => byId(id)?.querySelector<HTMLElement>("[data-trip]") ?? byId(id);

export function plotCourse() {
  /** Per leg: where on the page the world leaves one rest, and where it reaches the next */
  let legs: [number, number][] = [],
    views: { left: number; top: number; wide: number; high: number }[][] = [];
  const measure = () => {
    const high = window.innerHeight,
      page = window.scrollY;
    const top = (el: HTMLElement | null) => (el ? el.getBoundingClientRect().top + page : Infinity);
    const end = (el: HTMLElement | null) => (el ? el.getBoundingClientRect().bottom + page : Infinity);
    // From the layout alone, so an entrance animation does not disturb it
    const box = (el: HTMLElement) => {
      let left = 0,
        y = 0;
      for (let e: Element | null = el; e instanceof HTMLElement; e = e.offsetParent) {
        left += e.offsetLeft;
        y += e.offsetTop;
      }
      return { left, top: y, wide: el.offsetWidth, high: el.offsetHeight };
    };
    views = SECTIONS.map((id) =>
      [...(byId(id)?.querySelectorAll<HTMLElement>("[data-view]") ?? [])]
        .map(box)
        .filter((v) => v.wide > 0 && v.high > 0),
    );
    const chart = document.querySelector<HTMLElement>("[data-landing]")?.parentElement ?? null;
    const stage = document.querySelector<HTMLElement>("[data-stage]");
    const there = Math.max(LINKS_STOP, high * ARRIVED);
    legs = [
      // Each one ends when the next title is half way up the screen, soon after it begins to show (scene.css)
      // The island is the first port of the map, so it stays there until the map has gone under the menu
      [end(chart) - Math.max(120, high * 0.34), top(byId("projects")) - there],
      [end(main("projects")) - high * 0.5, top(byId("skills")) - there],
      [end(stage) - high * 0.3, top(byId("graph")) - high * 0.5],
      [end(main("graph")) - high * 0.6, top(byId("contact")) - high * 0.3],
    ];
    // On a very tall screen two rests can overlap. The way between them still needs some room.
    legs.forEach((leg, i) => {
      leg[0] = Math.max(leg[0], legs[i - 1]?.[1] ?? 0);
      leg[1] = Math.max(leg[1], leg[0] + high * 0.3);
    });
  };
  // Demos open, load late and change height, so every change of the page is measured again
  const grown = new ResizeObserver(measure);
  grown.observe(document.body);
  window.addEventListener("resize", measure);
  measure();
  return {
    place() {
      const y = window.scrollY,
        high = window.innerHeight,
        across = document.documentElement.clientWidth;
      views.forEach((all, chapter) => {
        const [first, second] = all;
        if (!first) {
          rooms[chapter] = undefined;
          return;
        }
        // The last picture goes on below the screen when the visitor arrives, so only the part above the bar counts
        const a =
            chapter === SUNRISE
              ? { ...first, high: Math.min(first.high, Math.max(high * 0.22, y + high - 104 - first.top)) }
              : first,
          b = second ?? a;
        // The picture rides with its part of the page. With two parts, it goes on to the second while words cover the middle.
        const from = a.top + a.high * 0.6 - high * 0.1,
          to = Math.max(from + high * 0.2, b.top - high * 0.8),
          t = share((y - from) / (to - from));
        const mix = (m: number, n: number) => m + (n - m) * t,
          middle = mix(a.top + a.high / 2, b.top + b.high / 2) - y;
        rooms[chapter] = {
          x: mix(a.left + a.wide / 2, b.left + b.wide / 2) / across,
          y: Math.min(1.15, Math.max(0.1, middle / high)),
          wide: mix(a.wide, b.wide) / across,
          high: mix(a.high, b.high) / high,
        };
      });
      let at = 0;
      for (const [from, to] of legs) at += share((y - from) / (to - from));
      return at;
    },
    stop() {
      grown.disconnect();
      window.removeEventListener("resize", measure);
    },
  };
}

/**
 * Without the world the chapters stand closer together, so the page gets shorter. Whoever is reading further down
 * keeps the same chapter in the same place while that happens.
 */
export function keepPlace(change: () => void) {
  const chapter = window.scrollY > 0 ? chapterHere() : undefined,
    here = chapter && byId(chapter.id);
  const before = here?.getBoundingClientRect().top ?? 0;
  change();
  // Right after React has put the new page there, and before anyone sees it
  if (here)
    queueMicrotask(() => {
      const off = here.getBoundingClientRect().top - before;
      if (Math.abs(off) > 1) scrollPageBy(off);
    });
}
