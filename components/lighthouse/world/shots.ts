import type { Filled } from "@/lib/list";
import { itemAt } from "@/lib/list";
import { COURSES } from "@/components/lighthouse/leading/marks";

/**
 * Where the camera stands for each scene, what it looks at, and where the
 * lighthouse sits in the frame (x: right, y: up) so the words have room.
 */
export interface Shot {
  from: [number, number, number];
  to: [number, number, number];
  shift: [number, number];
  phone: [number, number];
  lens: number;
}
/** A place on the safe course of a result: from there its two lights stand in line */
const onCourse = (result: number, away: number, high: number): Shot["from"] => {
  const a = (itemAt(COURSES, result - 1) * Math.PI) / 180;
  return [Math.sin(a) * away, high, Math.cos(a) * away];
};
export const SHOTS: Filled<Shot> = [
  { from: [-34, 7, 98], to: [0, 19, 0], shift: [0.25, 0.02], phone: [0.14, -0.21], lens: 36 },
  // The lighthouse stays on its side here, so a result that was found on the first screen can stay where it is
  { from: onCourse(1, 90, 10), to: [0, 17, 0], shift: [0.25, 0.1], phone: [0, 0.07], lens: 40 },
  { from: onCourse(2, 94, 19), to: [0, 18, 0], shift: [-0.2, 0.08], phone: [0, 0.07], lens: 42 },
  { from: onCourse(3, 112, 50), to: [0, 12, 0], shift: [0.2, 0.04], phone: [0, 0.07], lens: 42 },
];
/** Between the second result and the third the camera passes close by the lamp */
export const CLOSE_UP: Pick<Shot, "from" | "to" | "lens"> = { from: [3, 38, 27], to: [0, 33, 0], lens: 44 };
/**
 * The words of each result lie beside the tower: 1 right of it, -1 left. The beam on that side then leans away from
 * the viewer (more than 0) or towards them, whichever lifts it above the words from where the camera stands.
 */
export const WORDS: Record<number, [side: number, lean: number]> = { 2: [1, -0.4], 3: [-1, 0.65] };
