import type { RefObject } from "react";
import { whileMotionIsFine } from "@/lib/motion";
import { share, slowEnds } from "@/lib/smooth";
import { catchUp, soften } from "@/lib/soften";
import { RESULTS_END, middleOf, pacing } from "./results";

/** How far something is that begins at `start` and takes `length`: 0 before it, 1 after it */
const part = (at: number, start: number, length: number) => share((at - start) / length);
/** Something that cannot be seen cannot be pressed or read aloud either. Not "inherit": in a variable that empties the variable. */
const seen = (amount: number) => (amount > 0 ? "visible" : "hidden");
const up = (px: number) => (px ? `translateY(${px.toFixed(2)}px)` : "none");

/** Everything the opening shows at one place on the way, 0 to 1. The same place always gives the same answer. */
function pictureAt(at: number, stops: number) {
  const last = stops / (stops + 1),
    { first, read } = pacing();
  const intro = 1 - part(at, first.stay, first.gone - first.stay),
    ends = 1 - part(at, RESULTS_END + 0.04, 0.06),
    dusk = part(at, RESULTS_END + 0.06, 0.12);
  // The words move with the very first bit of scrolling. The screen itself is pinned here, so nothing else shows that the page answers.
  const look: Record<string, string> = {
    "--intro": intro.toFixed(3),
    "--intro-seen": seen(intro),
    "--intro-move": up(-first.up * part(at, 0, first.gone)),
    "--ends": ends.toFixed(3),
    "--ends-seen": seen(ends),
    "--dusk": dusk.toFixed(3),
    "--dusk-seen": seen(dusk),
    // The first result grows from beside the tower into the sky, between the first words and the place where everybody reads it
    "--glide": slowEnds(part(at, first.gone, (middleOf(1) - read.before - first.gone) * 0.8)).toFixed(3),
  };
  for (let i = 1; i <= stops; i++) {
    const middle = middleOf(i),
      come = part(at, middle - read.before, 0.04),
      go = part(at, middle + read.after - 0.035, 0.035);
    look[`--stop-${i}`] = (come - go).toFixed(3);
    look[`--stop-${i}-seen`] = seen(come - go);
    look[`--stop-${i}-move`] = up(32 * (1 - come) - 32 * go);
  }
  return { look, camera: last * part(at, 0, RESULTS_END) + (1 - last) * part(at, RESULTS_END + 0.02, 0.18) };
}

/**
 * Ties the opening to the scroll: the camera, and what is visible. Returns the way to stop it.
 *
 * It writes numbers on the section, and hero.css turns them into the look. It never holds on to the words or
 * buttons themselves: React may swap those for new ones, and an animation would go on fading the old ones.
 */
export function followScroll(section: HTMLElement, flight: RefObject<number>, stops: number) {
  return whileMotionIsFine(() => {
    // It only softens the scroll. It moves one number and knows nothing about the page.
    const place = soften(0.6, catchUp, (at) => {
      const { look, camera } = pictureAt(at, stops);
      flight.current = camera;
      // Only what changed, so the browser has nothing to restyle while the camera flies between two stops
      for (const [name, value] of Object.entries(look))
        if (section.style.getPropertyValue(name) !== value) section.style.setProperty(name, value);
    });
    let top = 0,
      way = 1;
    // Whole pixels, or the camera would stand a hair's breadth off on a phone, where a scroll can stop between two of them
    const reached = () => share((Math.round(window.scrollY) - top) / way);
    /** The section minus the screen that stays in place. Its own height, because a phone's window grows when the address bar goes. */
    const measure = () => {
      const screen = section.querySelector<HTMLElement>("[data-opening]")?.offsetHeight ?? window.innerHeight;
      top = Math.round(section.getBoundingClientRect().top + window.scrollY);
      way = Math.max(1, section.offsetHeight - screen);
      place.at(reached());
    };
    const onScroll = () => place.to(reached());
    const sizes = new ResizeObserver(measure);
    measure();
    sizes.observe(section);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      sizes.disconnect();
      window.removeEventListener("scroll", onScroll);
      place.stop();
      flight.current = 0;
      for (const name of Object.keys(pictureAt(0, stops).look)) section.style.removeProperty(name);
    };
  });
}
