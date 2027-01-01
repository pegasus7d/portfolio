import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";

/** The career chart: where the ports are, and the line the boat follows. The 3D world reads it too, so its boat keeps to the same line. */
export type Point = [number, number];
export interface Chart {
  w: number;
  h: number;
  ports: Filled<Point>;
  size: number;
}
/**
 * The same voyage drawn twice. The upright one leaves room for the card beside it, or below it on a phone. The wide one is
 * for a phone turned sideways, which has no height.
 */
export const WIDE: Chart = {
  w: 1000,
  h: 400,
  ports: [
    [112, 276],
    [372, 122],
    [622, 270],
    [880, 116],
  ],
  size: 40,
};
export const TALL: Chart = {
  w: 360,
  h: 320,
  ports: [
    [50, 236],
    [136, 86],
    [226, 226],
    [310, 78],
  ],
  size: 22,
};

/** Control points for a smooth line from one port to the next */
function leg({ ports }: Chart, i: number): [Point, Point, Point, Point] {
  const a = itemAt(ports, i),
    b = itemAt(ports, i + 1),
    before = itemAt(ports, i - 1),
    after = itemAt(ports, i + 2),
    k = 0.24;
  return [
    a,
    [a[0] + (b[0] - before[0]) * k, a[1] + (b[1] - before[1]) * k],
    [b[0] - (after[0] - a[0]) * k, b[1] - (after[1] - a[1]) * k],
    b,
  ];
}
export const legs = (chart: Chart) => chart.ports.slice(1).map((_, i) => leg(chart, i));
export function along(chart: Chart, p: number) {
  const i = Math.min(chart.ports.length - 2, Math.floor(p)),
    t = p - i,
    u = 1 - t,
    [a, b, c, d] = leg(chart, i);
  const mix = (k: 0 | 1) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k];
  const slope = (k: 0 | 1) => 3 * u * u * (b[k] - a[k]) + 6 * u * t * (c[k] - b[k]) + 3 * t * t * (d[k] - c[k]);
  return { x: mix(0), y: mix(1), turn: (Math.atan2(slope(1), slope(0)) * 180) / Math.PI };
}
/** Which of the two the styles show now. Asked from the box itself, so it can never differ from what is seen. */
export const shown = (box: { width: number; height: number }) => (box.height > box.width * 0.6 ? TALL : WIDE);
