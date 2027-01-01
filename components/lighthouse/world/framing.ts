import { MathUtils } from "three";
import type { Room } from "@/components/world/course";

export const down = MathUtils.radToDeg,
  up = MathUtils.degToRad;

/** What has to be seen at a rest, in degrees from the middle of the camera's view: left, right, top and bottom */
type Subject = [number, number, number, number];
/** The lens and the place in the frame that put a subject exactly in the free part of the picture, as large as fits */
export function fit([l, r, t, b]: Subject, room: Room, width: number, height: number, widest = 64) {
  const from = (a: number) => Math.tan(up(a)),
    x1 = from(l),
    x2 = from(r),
    y1 = from(b),
    y2 = from(t);
  const lens = MathUtils.clamp(
    2 * down(Math.atan(height / 2 / Math.min((room.wide * width) / (x2 - x1), (room.high * height) / (y2 - y1)))),
    22,
    widest,
  );
  const size = height / 2 / Math.tan(up(lens / 2));
  return {
    lens,
    x: room.x - 0.5 - ((x1 + x2) / 2) * (size / width),
    y: 0.5 - room.y - ((y1 + y2) / 2) * (size / height),
  };
}
/** The free part of the picture when nobody has said where it is */
export const MIDDLE: Room = { x: 0.5, y: 0.5, wide: 0.9, high: 0.5 };
