import { MathUtils, Vector3 } from "three";
import type { Filled } from "@/lib/list";

/**
 * Where things are in the one world. The lighthouse is the middle, and the night is one lap around it: south at
 * dusk, east at midnight, north in harbour, west in the storm, and south again at sunrise. Places are an angle
 * around the lighthouse (0 is south, 90 is east) and a distance from it. Small, because the opening loads it too.
 */
export const STATIONS: Filled<number> = [62, 82, 102];
export function spot(angle: number, far: number, y = 0, out = new Vector3()) {
  const a = MathUtils.degToRad(angle);
  return out.set(Math.sin(a) * far, y, Math.cos(a) * far);
}
/** Sunrise: the viewer is in the west, as an angle like the ones above, so they look east past the tower */
export const MORNING = 268;
/** Where the sun comes up late in February at 22 degrees north: a little south of east, in degrees from north. And how high it stands by then. */
export const SUN = { around: 99.7, high: 5 };
/** The direction of something in the sky, from its degrees around from north over east and its height above the sea */
export function towards(around: number, high: number) {
  const a = MathUtils.degToRad(around),
    h = MathUtils.degToRad(high);
  return new Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
}

/** The harbour's own measure: x to the right, y up, d away from the viewer. They look south, at the lighthouse. */
export const inHarbour = (x: number, y: number, d: number, out = new Vector3()) => out.set(-50 - x, y, d - 150);

/** Midnight: where the viewer is for one of the three lights. The lighthouse stays to the left of the words. */
export const LOOKOUT = { far: 250, turned: -5 };
/** A place on the water as that viewer sees it: `ahead` metres in front of them and `side` metres to the right */
export function seenFrom(angle: number, far: number, yaw: number, ahead: number, side: number, out = new Vector3()) {
  const y = MathUtils.degToRad(yaw);
  spot(angle, far, 0, out);
  out.x += -Math.sin(y) * ahead + Math.cos(y) * side;
  out.z += -Math.cos(y) * ahead - Math.sin(y) * side;
  return out;
}
