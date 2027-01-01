import { afterEach, beforeEach, expect, test } from "bun:test";
import { arrivesIn, spring } from "@/lib/spring";

const real = { ask: globalThis.requestAnimationFrame, off: globalThis.cancelAnimationFrame };
const clock = performance.now.bind(performance);
let now = 0,
  waiting: FrameRequestCallback | undefined;
/** Lets time pass, frame by frame */
const pass = (ms: number, step = 1) => {
  for (const end = now + ms; now < end;) {
    now += step;
    const then = waiting;
    waiting = undefined;
    then?.(now);
  }
};
beforeEach(() => {
  now = 0;
  waiting = undefined;
  performance.now = () => now;
  Object.assign(globalThis, {
    requestAnimationFrame: (then: FrameRequestCallback) => {
      waiting = then;
      return 1;
    },
    cancelAnimationFrame: () => {
      waiting = undefined;
    },
  });
});
afterEach(() => {
  Object.assign(globalThis, { requestAnimationFrame: real.ask, cancelAnimationFrame: real.off });
  performance.now = clock;
});

/** One number on the spring of the phone menu, and where it is */
const one = () => {
  let at = 0;
  const moves = spring(arrivesIn(0.3, 0.15), [0], ([x = 0]) => {
    at = x;
  });
  return { ...moves, at: () => at };
};

test("the menu moves on the same curve as it did with framer-motion, goes a little too far and rests exactly in its place", () => {
  const menu = one();
  menu.to([1]);
  pass(1);
  // Read from the browser on 1 Jan 2027, before that package was removed
  for (const [ms, place] of [
    [20, 0.05],
    [51, 0.2394],
    [102, 0.5835],
  ] as const) {
    pass(ms - (now - 1));
    expect(menu.at()).toBeCloseTo(place, 2);
  }
  let most = 0;
  for (let i = 0; i < 1000; i++) {
    pass(1);
    most = Math.max(most, menu.at());
  }
  expect(most).toBeGreaterThan(1);
  expect(most).toBeLessThan(1.02);
  expect(menu.at()).toBe(1);
  expect(waiting, "It asks for frames although nothing moves any more").toBeUndefined();
});

test("a spring that is turned round on its way keeps its speed, unless it is told where to begin", () => {
  const free = one(),
    held = one();
  free.to([100]);
  pass(81);
  const at = free.at();
  free.to([0]);
  pass(5);
  expect(free.at(), "It should still go on a little before it turns").toBeGreaterThan(at);
  pass(1500);
  expect(free.at()).toBe(0);
  held.to([0], [at]);
  pass(6);
  expect(held.at(), "It should start standing still").toBeLessThan(at);
  expect(held.at()).toBeGreaterThan(at * 0.9);
});

test("a spring that was stopped stays where it is, and can begin again from there", () => {
  const menu = one();
  menu.to([1]);
  pass(60);
  menu.stop();
  const at = menu.at();
  pass(200);
  expect(menu.at()).toBe(at);
  menu.to([0], [at]);
  pass(1500);
  expect(menu.at()).toBe(0);
});
