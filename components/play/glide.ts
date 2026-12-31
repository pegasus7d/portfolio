/** Moves a number from one value to another, slow at both ends. Returns the way to stop it. */
export function glide(from: number, to: number, ms: number, onMove: (value: number) => void) {
  const start = performance.now();
  const tick = (t: number) => {
    // A frame can have been asked for just before the start: that is 0, not a step backwards
    const k = Math.min(1, Math.max(0, (t - start) / ms)), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
    onMove(from + (to - from) * e);
    if (k < 1) frame = requestAnimationFrame(tick);
  };
  let frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
