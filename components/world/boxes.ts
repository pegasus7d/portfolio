import type { Light } from "@/components/lighthouse/world/world";
import { smooth } from "@/lib/smooth";

/**
 * Lets the light of the world fall on the boxes in front of it. Each box holds a few empty layers (Lit.tsx), and this
 * engine moves only their transparency and place. The box itself and its words are never styled again.
 */
type Part = "storm" | "dawn" | "left" | "right" | "gleam" | "rim" | "flash";
const PARTS: Part[] = ["storm", "dawn", "left", "right", "gleam", "rim", "flash"];
interface Box {
  parts: Map<Part, HTMLElement | null>;
  said: Record<string, string>;
}
interface Seen {
  box: Box;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** How far to each side of the viewer a passing beam still reaches a box, in degrees */
const REACH = 38;

/**
 * The boxes that may be lit. A box adds itself when React has taken it over, see Lit.tsx. Parts of the page arrive late,
 * and a style written before that differs from what React expects, so it would report a page that does not match.
 */
const all = new Set<HTMLElement>();
export function readyToBeLit(box: HTMLElement) {
  all.add(box);
  return () => {
    all.delete(box);
  };
}

export function lightBoxes() {
  const known = new WeakMap<Element, Box>();
  let seen: Seen[] = [],
    wide = 1,
    high = 1;

  const boxOf = (el: Element) => {
    const old = known.get(el);
    if (old) return old;
    const box: Box = {
      said: {},
      parts: new Map(PARTS.map((p) => [p, el.querySelector<HTMLElement>(`[data-part="${p}"]`)])),
    };
    known.set(el, box);
    return box;
  };
  /** Written only when it is new, so a quiet night costs nothing */
  const say = (box: Box, part: Part, name: "opacity" | "transform", value: string) => {
    if (box.said[part + name] === value) return;
    box.said[part + name] = value;
    const el = box.parts.get(part);
    if (el) el.style[name] = value;
  };

  return {
    /** Which boxes are on screen, and where. Called before anything is written in this frame. */
    find(width: number, height: number) {
      wide = width;
      high = height;
      seen = [];
      for (const el of all) {
        const r = el.getBoundingClientRect();
        if (r.width && r.bottom > 0 && r.top < height)
          seen.push({ box: boxOf(el), x: r.left, y: r.top, width: r.width, height: r.height });
      }
    },
    /** The world gives up or is left: the boxes go back to their calm look */
    stop() {
      for (const el of all) for (const part of boxOf(el).parts.values()) part?.removeAttribute("style");
    },
    light(now: Light) {
      const night = 1 - now.dawn;
      for (const { box, x, y, width, height } of seen) {
        // At sea the beam sweeps past the viewer from one side to the other, and past the box with them
        let at = 0.5 + now.passing / 50,
          much = (1 - smooth(REACH * 0.3, REACH, Math.abs(now.passing))) * (1 - now.above);
        // Over the map it turns like the hand of a clock, and the box is lit where the hand lies on it
        for (const hand of now.above ? now.hands : []) {
          const long = Math.hypot(hand.x * wide, hand.y * high) || 1,
            dx = (hand.x * wide) / long,
            dy = (hand.y * high) / long;
          const down = y + height / 2 - now.lamp.y * high,
            go = Math.abs(dy) > 0.05 ? down / dy : -1,
            cross = (now.lamp.x * wide + dx * go - x) / width;
          const lit = go > 0 ? (1 - smooth(0.5, 0.9, Math.abs(cross - 0.5))) * now.above : 0;
          if (lit > much) {
            much = lit;
            at = cross;
          }
        }
        // The same light twice: a breath of it on the pane, and all of it on the edge
        for (const part of ["gleam", "rim"] as const) {
          say(box, part, "opacity", (much * (1 - 0.6 * now.dawn)).toFixed(2));
          if (much > 0.005) say(box, part, "transform", `translateX(${Math.round((at - 0.5) * width)}px)`);
        }
        say(box, "storm", "opacity", (now.storm * night).toFixed(2));
        say(box, "dawn", "opacity", now.dawn.toFixed(2));
        // The moon or the sun: the edge on its side is lit, the other keeps a little from the sky
        const strong = 1 - 0.6 * now.storm * night;
        say(box, "left", "opacity", (strong * smooth(0.7, -0.5, now.side)).toFixed(2));
        say(box, "right", "opacity", (strong * smooth(-0.7, 0.5, now.side)).toFixed(2));
        // A soft echo of lightning far away
        say(box, "flash", "opacity", (now.flash * 0.4).toFixed(2));
      }
    },
  };
}
