import type { Filled } from "@/lib/list";
import { smooth } from "@/lib/smooth";

/**
 * Leading lights, as harbours have them: two lights, one behind the other. A ship is on the safe course where they stand in line.
 * The far one is the lamp of the tower. The near one stands on a rock in the water, at a place of its own for each result.
 */

/** The safe course for each result, in degrees around the tower: from there both lights are one line */
export const COURSES: Filled<number> = [-11, 46, -40];
/** The parts of the flight: to each of the results, and then up until the island is a mark on a map */
export const LEGS = COURSES.length + 1;
/** How far from the tower the near light stands, in metres: in open water on each course. How high its flame is, and the foot of what stands out of the water. */
export const FAR = 50,
  FLAME = 6.5,
  FOOT = 1.2;
/** How many points the line on the sea chart is made of. The sparks of the last result lie down along it. */
export const CHART_POINTS = 32;

/** Which pair of lights belongs to a place of the flight. 1 is the first result, 2 the second. They change where neither is seen. */
export const pairAt = (at: number) => Math.min(COURSES.length - 1, Math.max(0, Math.round(at) - 1));

/**
 * How much of a pair is there, from 0 to 1. The first one is there from the start. Each one leaves with its result.
 * In one piece: nothing of it depends on how long somebody has been there. Where the first screen has no room for two lights,
 * it stays as it is, and they come with the result.
 */
export function shownAt(at: number, room = true) {
  const stop = pairAt(at) + 1,
    comes = stop === 1 ? (room ? 1 : smooth(0.35, 0.8, at)) : smooth(stop - 0.5, stop - 0.36, at);
  return comes * (1 - smooth(stop + 0.24, stop + 0.46, at));
}

/** How much the course decides and not the hand, 0 to 1. Close to a result it takes over, so scrolling alone meets every pair. */
export function ledAt(at: number) {
  const stop = pairAt(at) + 1;
  return stop === 1 ? smooth(0.5, 0.82, at) : smooth(stop - 0.24, stop - 0.08, at);
}
/** Where a result can be found by hand: from the moment its pair is there until the course brings everybody to it */
export const openAt = (at: number) => ledAt(at) < 0.5 && shownAt(at) > 0.3 && at < pairAt(at) + 1;
