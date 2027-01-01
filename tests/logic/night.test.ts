import { expect, test } from "bun:test";
import { Matrix3, Vector3 } from "three";
import { hourAt, turnSky } from "@/components/lighthouse/world/extras/hours";
import { buildLightning } from "@/components/lighthouse/world/weather";

/** Where a star stands at an hour: degrees above the sea, and degrees around from north over east. Its place on the sky is given in hours and degrees, as in any star chart. */
function seen(star: [number, number], hour: number) {
  const [along, north] = [(star[0] * Math.PI) / 12, (star[1] * Math.PI) / 180];
  const { x, y, z } = new Vector3(
    Math.cos(north) * Math.cos(along),
    Math.cos(north) * Math.sin(along),
    Math.sin(north),
  ).applyMatrix3(turnSky(hour, new Matrix3()));
  return { up: (Math.asin(y) * 180) / Math.PI, around: ((Math.atan2(x, -z) * 180) / Math.PI + 360) % 360 };
}
const POLE_STAR: [number, number] = [2.53, 89.26],
  BETELGEUSE: [number, number] = [5.92, 7.41],
  SOUTHERN_CROSS: [number, number] = [12.5, -60];

test("the sky turns around the pole star, which stays where it is all night", () => {
  for (const hour of [19, 22, 24, 27, 30]) {
    expect(seen(POLE_STAR, hour).up, `At ${hour} it stands as high as the place is far north`).toBeWithin(21.5, 23.1);
    expect(Math.abs(seen(POLE_STAR, hour).around - 180), `At ${hour} it is in the north`).toBeGreaterThan(178);
  }
});

test("Orion goes down in the west at midnight, and the Southern Cross stands in the south in the harbour", () => {
  const orion = seen(BETELGEUSE, hourAt(1, 1)),
    cross = seen(SOUTHERN_CROSS, hourAt(1, 2));
  expect(orion.around).toBeWithin(255, 280);
  expect(orion.up).toBeWithin(15, 40);
  expect(cross.around).toBeWithin(172, 188);
  expect(cross.up).toBeGreaterThan(3);
});

test("time only goes forward on the way down the page, and never jumps", () => {
  const way = [
      ...Array.from({ length: 101 }, (_, i) => hourAt(i / 100, 0)),
      ...Array.from({ length: 401 }, (_, i) => hourAt(1, i / 100)),
    ],
    steps = way.slice(1).map((hour, i) => hour - (way[i] ?? 0));
  expect([way[0], way.at(-1)]).toEqual([19, 30.3]);
  expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...steps)).toBeLessThan(0.1);
});

test("lightning is rare and soft: at most one in three seconds, and never a flicker", () => {
  const flash = buildLightning(),
    bright = Array.from({ length: 60 * 60 }, (_, i) => flash(i / 60, 1, Math.floor(i / 120) % 2 === 1));
  const peaks = bright.flatMap((b, i) => (b > 0.9 && (bright[i - 1] ?? 0) <= 0.9 ? [i / 60] : []));
  expect(peaks.length, "It never comes").toBeGreaterThan(3);
  for (const [i, at] of peaks.slice(1).entries()) expect(at - (peaks[i] ?? 0)).toBeGreaterThanOrEqual(3);
  const jumps = bright.slice(1).map((b, i) => Math.abs(b - (bright[i] ?? 0)));
  expect(Math.max(...jumps), "It is switched on instead of swelling").toBeLessThan(0.25);
});
