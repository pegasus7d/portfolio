import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { plant } from "@/scripts/render/bvh.mjs";
import { develop } from "@/scripts/render/develop.mjs";
import { PLACES } from "@/scripts/render/places.mjs";

/** The same triangles on every run: three corners close to each other, somewhere in a box of ten metres */
function scattered(count: number) {
  let seed = 7;
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  return Float32Array.from(Array.from({ length: count }, () => { const middle = [next() * 10, next() * 10, next() * 10]; return Array.from({ length: 9 }, (_, i) => (middle[i % 3] ?? 0) + next()); }).flat());
}

test("the tree of boxes keeps every triangle once, and each box holds all that is in it", () => {
  const corners = scattered(900), { tree, order } = plant(corners), met: number[] = [], outside: number[] = [];
  const walk = (node: number, around: number[][]) => {
    for (const side of [0, 8]) {
      const box = Array.from(tree.subarray(node * 16 + side, node * 16 + side + 8)), [x0 = 0, y0 = 0, z0 = 0, first = 0, x1 = 0, y1 = 0, z1 = 0, many = 0] = box, boxes = [...around, [x0, y0, z0, x1, y1, z1]];
      // on purpose: no triangles here means another node. One that is never reached is missing from `met`
      if (!many) { walk(first, boxes); continue; }
      for (const t of order.subarray(first, first + many)) {
        met.push(t);
        corners.subarray(t * 9, t * 9 + 9).forEach((v, i) => { if (boxes.some((b) => v < (b[i % 3] ?? 0) - 1e-5 || v > (b[3 + (i % 3)] ?? 0) + 1e-5)) outside.push(t); });
      }
    }
  };
  walk(0, []);
  expect(met.sort((a, b) => a - b)).toEqual(Array.from({ length: 900 }, (_, i) => i));
  expect(outside).toEqual([]);
});

test("more light makes a brighter picture, and the top line of it comes first", () => {
  const wide = 32, high = 24, raw = new Float32Array(wide * high * 12);
  // Two rounds of light, lying upside down as the graphics chip gives it: the last lines are the sky
  for (let i = 0; i < wide * high; i++) { const sky = i >= (wide * high) / 2 ? 0.8 : 0.02; raw.set([sky, sky, sky, 2], i * 4); raw.set([1, 1, 1, 2], (wide * high + i) * 4); raw.set([0, 2, 0, 20], (wide * high * 2 + i) * 4); }
  const picture = develop(raw, wide, high), grey = (x: number, y: number) => picture[(y * wide + x) * 3] ?? 0;
  expect(grey(16, 3)).toBeGreaterThan(grey(16, 20) + 60);
});

test("the Integrations ship carries one small lamp for each app its page speaks of", () => {
  const apps = Number(/to (\d+) business apps/.exec(readFileSync("content/projects/integrations.md", "utf8"))?.[1]);
  const cables = PLACES.deck.ship.strings(() => 2, () => 2);
  // A cable of 13 steps has a lamp at each step but the last
  expect(cables.reduce((sum, [, , steps]) => sum + Number(steps) - 1, 0)).toBe(apps);
});
