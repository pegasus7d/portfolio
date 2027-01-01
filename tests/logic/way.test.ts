import { expect, test } from "bun:test";
import { between, boatAt, cameraAt, evenly } from "@/components/lighthouse/world/way";

const LAMP = 35,
  steps = Array.from({ length: 101 }, (_, i) => i / 100),
  /** Straight above the map, and at sea in front of the projects. As measured on a wide screen */
  SAME = { lens: 40, x: 0, y: 0 },
  ABOVE = { ...SAME, angle: 0, yaw: 0, far: 15, high: 760, pitch: -89 },
  AT_SEA = { ...SAME, angle: 62, yaw: 57, far: 250, high: 11, pitch: -4 };

test("a way begins and ends at rest, and is never much quicker than it has to be", () => {
  expect([evenly(-1), evenly(0), evenly(0.5), evenly(1), evenly(2)]).toEqual([0, 0, 0.5, 1, 1]);
  const speeds = steps.slice(1).map((t, i) => (evenly(t) - evenly(steps[i] ?? 0)) * 100);
  expect(Math.max(...speeds)).toBeLessThan(1.4);
  expect(speeds.at(0), "It jumps off instead of picking up speed").toBeLessThan(0.1);
  expect(speeds.at(-1), "It stops dead").toBeLessThan(0.1);
});

test("the boat is ahead of the camera all the way, and both arrive", () => {
  for (const t of steps.slice(1, -1)) expect(boatAt(t), `At ${t} of the way`).toBeGreaterThan(cameraAt(t));
  expect([boatAt(1), cameraAt(1)]).toEqual([1, 1]);
});

test("coming down from the map the view turns evenly, and the camera never dives under water", () => {
  const way = steps.map((t) => between(LAMP, ABOVE, AT_SEA, evenly(t))),
    turns = way.slice(1).map((p, i) => Math.abs(p.pitch - (way[i]?.pitch ?? 0)) * 100);
  expect(way[0]?.pitch).toBeCloseTo(ABOVE.pitch);
  expect(way.at(-1)?.high).toBeCloseTo(AT_SEA.high);
  expect(way.at(-1)?.far).toBeCloseTo(AT_SEA.far);
  // 85 degrees in all. The old way turned at 480 for each screen of scrolling
  expect(Math.max(...turns), "The view is thrown around").toBeLessThan(135);
  for (const { high } of way) expect(high).toBeGreaterThan(AT_SEA.high - 0.1);
});
