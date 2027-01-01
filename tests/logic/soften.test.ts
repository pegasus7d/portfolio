import { expect, test } from "bun:test";
import { catchUp, comeIn, soften } from "@/lib/soften";
import { stoppedClock } from "./frames";

const { pass, moving } = stoppedClock();

/** What GSAP 3.14 gave, which moved this until 1 Jan 2027. The numbers stay, so the opening keeps the feel the owner agreed to. */
const GSAP = {
  expo: [
    [0.05, 0.29149],
    [0.1, 0.49686],
    [0.25, 0.82292],
    [0.5, 0.97656],
    [0.75, 0.99844],
    [0.9, 0.9998],
  ],
  power3: [
    [0.05, 0.18549],
    [0.1, 0.3439],
    [0.25, 0.68359],
    [0.5, 0.9375],
    [0.75, 0.99609],
    [0.9, 0.9999],
  ],
  /** The frame, and where the picture was. For the reader below. */
  scrub: [
    [6, 0.05535],
    [11, 0.1369],
    [14, 0.18186],
    [20, 0.22174],
    [33, 0.32171],
    [35, 0.3781],
    [40, 0.40923],
    [45, 0.32869],
    [50, 0.2496],
    [60, 0.20629],
    [92, 0.45438],
    [94, 0.62695],
    [100, 0.88421],
    [120, 0.99957],
  ],
} as const;

test("something that comes in is quick at first and slow at the end, as agreed", () => {
  for (const [t, way] of GSAP.expo) expect(catchUp(t)).toBeCloseTo(way, 4);
  for (const [t, way] of GSAP.power3) expect(comeIn(t)).toBeCloseTo(way, 4);
});

/** What a reader does, one place for each frame: a slow wheel, a stop, a jump, a way back, and a stop at the end */
const READER = [
  ...Array.from({ length: 12 }, (_, i) => i * 0.02),
  ...Array.from({ length: 20 }, () => 0.24),
  ...Array.from({ length: 4 }, () => 0.5),
  ...Array.from({ length: 10 }, (_, i) => 0.5 - i * 0.03),
  ...Array.from({ length: 45 }, () => 0.2),
  ...Array.from({ length: 50 }, () => 1),
];
test("the opening follows a slow wheel, a jump and a way back, frame by frame as agreed", () => {
  const seen: number[] = [],
    way = soften(0.6, catchUp, (at) => seen.push(at));
  READER.forEach((goal, i) => {
    way.to(goal);
    pass(1000 / 60, 1000 / 60);
    // A picture that has arrived is not drawn again
    if (seen.length <= i) seen.push(seen.at(-1) ?? 0);
  });
  for (const [i, place] of GSAP.scrub) expect(seen[i], `frame ${i}`).toBeCloseTo(place, 4);
  expect(seen.at(-1)).toBe(1);
});

test("the opening comes to rest, also when the page reports the same place again", () => {
  const drawn: number[] = [],
    way = soften(1, catchUp, (at) => drawn.push(at));
  way.to(1);
  for (let i = 0; i < 4; i++) {
    pass(500, 500);
    way.to(1);
  }
  expect(drawn.at(-1)).toBe(1);
  expect(moving()).toBe(false);
  way.at(0.3);
  expect(drawn.at(-1)).toBe(0.3);
  way.to(0.3);
  expect(moving()).toBe(false);
  way.to(1);
  way.stop();
  expect(moving()).toBe(false);
});
