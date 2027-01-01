import { MathUtils } from "three";
import { share } from "@/lib/smooth";

/** How the camera gets from one chapter to the next. Only numbers, so a test can follow every step of the way. */

/** The share of a way in which it picks up speed, and the same again in which it slows down. In between the speed stays the same. */
const SOFT = 0.25;
/** An even way: soft at both ends, and never much quicker than it has to be. 0 to 1 */
export function evenly(t: number) {
  const x = share(t);
  if (x < SOFT) return x ** 2 / (2 * SOFT * (1 - SOFT));
  if (x > 1 - SOFT) return 1 - (1 - x) ** 2 / (2 * SOFT * (1 - SOFT));
  return (x - SOFT / 2) / (1 - SOFT);
}
/** The boat sets off first, and the camera follows it. Both are there at the end. */
export const BOAT_LEADS = 0.12;
export const cameraAt = (t: number) => evenly((t - BOAT_LEADS) / (1 - BOAT_LEADS));
export const boatAt = (t: number) => evenly(t / (1 - BOAT_LEADS));

/** Where a camera stands, seen from the lamp: how far away, how high, and how far up or down it looks */
interface Stand {
  far: number;
  high: number;
  pitch: number;
}
/**
 * A camera between two places, `f` of the way. It moves on an arc around the lamp, so the lighthouse keeps its height in the
 * picture and the view turns by the same amount on every part of the way, also coming down from straight above.
 */
export function around(lamp: number, a: Stand, b: Stand, f: number): Stand {
  const arc = ({ far, high, pitch }: Stand) => {
    const up = Math.atan2(high - lamp, far);
    return { up, long: Math.hypot(far, high - lamp), over: pitch + MathUtils.radToDeg(up) };
  };
  const from = arc(a),
    to = arc(b),
    up = MathUtils.lerp(from.up, to.up, f),
    // Nearer by the same factor on each part of the way
    long = from.long * (to.long / from.long) ** f;
  return {
    far: long * Math.cos(up),
    high: lamp + long * Math.sin(up),
    pitch: MathUtils.lerp(from.over, to.over, f) - MathUtils.radToDeg(up),
  };
}
