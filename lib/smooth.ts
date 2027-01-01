/** A part of a whole, never less than 0 and never more than 1 */
export const share = (x: number) => Math.min(1, Math.max(0, x));
/** Goes from 0 to 1 while x goes from a to b, softly at both ends. Outside of them it stays 0 or 1. */
export const smooth = (a: number, b: number, x: number) => {
  const t = share((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** For a way that takes a fixed time: slow at both ends. `t` goes from 0 to 1. */
export const slowEnds = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
/** One step nearer to a goal that may move, as quick on a slow screen as on a fast one. `step` is in seconds, and a larger `pull` is quicker. */
export const nearer = (at: number, goal: number, pull: number, step: number) =>
  at + (goal - at) * (1 - Math.exp(-step * pull));
