import { expect, test } from "bun:test";
import { fade } from "@/components/lighthouse/world/extras/fade";

const STEP = 1 / 60;

test("an extra that somebody can see comes in slowly, and the world does not rest before it is there", () => {
  let now = { much: 0, moving: true },
    frames = 0;
  while (now.moving && frames < 1000) {
    const before = now.much;
    now = fade(before, { goal: 1, here: 1, step: STEP });
    expect(now.much).toBeGreaterThan(before);
    frames++;
  }
  expect(now).toEqual({ much: 1, moving: false });
  expect(frames * STEP, "seconds on the way").toBeGreaterThan(1);
  expect(frames * STEP, "seconds on the way").toBeLessThan(3);
});

test("an extra that nobody can see is there at once, and keeps nothing awake", () => {
  expect(fade(0, { goal: 1, here: 0, step: STEP })).toEqual({ much: 1, moving: false });
  expect(fade(0.4, { goal: 0, here: 0, step: STEP })).toEqual({ much: 0, moving: false });
});

test("the harbour wall does not rise before the eyes of a visitor, but it may leave", () => {
  expect(fade(0, { goal: 1, here: 1, step: STEP, waits: true })).toEqual({ much: 0, moving: false });
  expect(fade(0, { goal: 1, here: 0, step: STEP, waits: true }).much).toBe(1);
  expect(fade(1, { goal: 0, here: 1, step: STEP, waits: true }).much).toBeLessThan(1);
});
