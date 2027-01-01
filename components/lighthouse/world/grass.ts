import { smooth } from "@/lib/smooth";

/** Tufts on the island. They stand in no order, so any first part of the list is spread over the whole meadow. */
export const TUFTS = 3600;
/** Tufts on the rocks right in front of the opening camera. They come first in the list. */
export const CLOSE_BY = 190;
/** Up to here every tuft can be told from the next, in metres from the lighthouse */
const NEAR = 140,
  FAR = 185;
/** The share that is left from far away. There a blade is thinner than a point of the screen. */
const LEFT = 0.3;
/** So many tufts are on their way into the ground at the same time, as a share of all */
export const SINKING = 0.1;

/** How much of the grass is drawn from this far away: a share of all, and how many tufts that are. They sink one after the other, so nothing jumps. */
export function grassFrom(metres: number) {
  const share = 1 - (1 - LEFT) * smooth(NEAR, FAR, metres);
  return { share, tufts: Math.min(TUFTS, Math.ceil(TUFTS * share * (1 + SINKING))) };
}
