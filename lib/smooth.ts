/** Goes from 0 to 1 while x goes from a to b, softly at both ends. Outside of them it stays 0 or 1. */
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
