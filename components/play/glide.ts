import { share, slowEnds } from "@/lib/smooth";

/** Moves a number from one value to another, slow at both ends. Returns the way to stop it. */
export function glide(from: number, to: number, ms: number, onMove: (value: number) => void) {
  const start = performance.now();
  const tick = (t: number) => {
    // A frame can have been asked for just before the start: that is 0, not a step backwards
    const k = share((t - start) / ms);
    onMove(from + (to - from) * slowEnds(k));
    if (k < 1) frame = requestAnimationFrame(tick);
  };
  let frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
