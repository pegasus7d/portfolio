/** The opening as shares of its scroll, 0 to 1. The flight follows it, and the trip slows down where there is something to read. */
export const RESULTS = 3;
/** The share of the scroll for the three results. The rest is the climb, until the sea is a map. */
export const RESULTS_END = 0.7;
interface Pace {
  /** The first words go between these two places, and this many pixels up on their way */
  first: { stay: number; gone: number; up: number };
  /** How far before and after its middle a result can be read */
  read: { before: number; after: number };
}
const WIDE: Pace = { first: { stay: 0.05, gone: 0.12, up: 80 }, read: { before: 0.065, after: 0.075 } };
/**
 * On an upright screen the tower rises right through the first words, so they leave before the lamp gets there. And the results
 * stay until the camera moves again, so no stretch of scrolling tells nothing.
 */
const UPRIGHT: Pace = { first: { stay: 0.015, gone: 0.06, up: 150 }, read: { before: 0.09, after: 0.1 } };
export const pacing = () => (window.matchMedia("(orientation: portrait)").matches ? UPRIGHT : WIDE);
export const middleOf = (result: number) => (result / RESULTS) * RESULTS_END;
