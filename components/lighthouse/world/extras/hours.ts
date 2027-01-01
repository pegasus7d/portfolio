import { MathUtils } from "three";
import type { Matrix3 } from "three";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { smooth } from "@/lib/smooth";

/**
 * The real sky. North is where the opening looks, and the pole star stands as high above the sea as the place is far north:
 * 22 degrees, as in Kharagpur. The night is late in February, when the Plough rises as Orion goes down.
 */
const NORTH = MathUtils.degToRad(22.3);
/** What a clock that follows the stars shows at midnight on that night, in hours */
const MIDNIGHT = 10.2;

/** Turns the sky to an hour: 19 is dusk, 24 is midnight, 30 is six in the morning. Once round in a little less than a day. */
export function turnSky(hour: number, out: Matrix3) {
  const a = MathUtils.degToRad((MIDNIGHT + (hour - 24) * 1.0027) * 15),
    [c, s] = [Math.cos(a), Math.sin(a)],
    [cn, sn] = [Math.cos(NORTH), Math.sin(NORTH)];
  // From the sky's own directions to ours: x is east, y is up, z is south
  return out.set(-s, c, 0, cn * c, cn * s, sn, sn * c, sn * s, -cn);
}
/** The hour at each chapter, from the map to the sunrise */
const HOURS: Filled<number> = [21.5, 24, 26, 28, 30.3];
/** The hour of the night at each place. Dusk is at the top of the page. */
export function hourAt(progress: number, place: number) {
  if (place <= 0) return MathUtils.lerp(19, HOURS[0], progress);
  const i = Math.min(HOURS.length - 2, Math.floor(place));
  return MathUtils.lerp(itemAt(HOURS, i), itemAt(HOURS, i + 1), smooth(0, 1, place - i));
}
