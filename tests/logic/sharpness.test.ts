import { expect, test } from "bun:test";
import { firstSharpness, keepSharp } from "@/lib/sharpness";

const PHONE = { usual: 1.25, least: 0.65, most: 2 },
  SCREEN = 1000 / 60;
/** A made-up phone. One picture costs `fixed` ms, and `each` ms more for every point drawn per point of the page. */
const phone = (fixed: number, each: number) => (sharp: number) =>
  Math.max(1, Math.ceil((fixed + each * sharp ** 2) / SCREEN)) * SCREEN;

/** One minute with this phone: how sharp it ends, how often that changed, and how many pictures came late */
function minute(cost: (sharp: number) => number, start = PHONE.usual) {
  const sharpness = keepSharp({ ...PHONE, start });
  const seen = { sharp: start, changes: 0, late: 0, gaveUp: false };
  for (let t = 0; t < 60_000 && !seen.gaveUp;) {
    const ms = cost(sharpness.now());
    t += ms;
    if (ms > 25) seen.late++;
    const then = sharpness.frame(ms);
    if (then === "change") seen.changes++;
    seen.gaveUp = then === "give up";
  }
  return { ...seen, sharp: sharpness.now() };
}

test("a strong phone becomes as sharp as it may, and stays there", () => {
  expect(minute(phone(3, 2))).toEqual({ sharp: 2, changes: 3, late: 0, gaveUp: false });
  expect(minute(phone(3, 2), 2)).toEqual({ sharp: 2, changes: 0, late: 0, gaveUp: false });
});

test("a phone that can carry the usual sharpness keeps it, and the picture does not go up and down for ever", () => {
  const { sharp, changes, late } = minute(phone(4, 6));
  expect(sharp).toBe(1.25);
  expect(changes, "three tries, each up and down again").toBe(6);
  expect(late, "pictures that came late in a whole minute").toBeLessThan(20);
});

test("a weak phone gets a softer picture, as before, and one without a hope gets the plain page just as soon", () => {
  const weak = minute(phone(5, 9));
  expect(weak.sharp).toBe(1);
  expect(weak.late).toBeLessThan(50);
  // Four steps down with 27 late pictures each, as it was until 1 Jan 2027
  expect(minute(phone(10, 20))).toMatchObject({ sharp: 0.65, late: 108, gaveUp: true });
});

test("a picture that was softened by a busy moment gets sharp again", () => {
  const sharpness = keepSharp({ ...PHONE, start: 2 });
  for (let i = 0; i < 6; i++) sharpness.frame(40);
  expect(sharpness.now()).toBeCloseTo(1.6);
  for (let i = 0; i < 200; i++) sharpness.frame(SCREEN);
  expect(sharpness.now()).toBe(2);
});

test("a phone begins as sharp as it can carry, and a weak one as before", () => {
  // What a picture cost at 1.25 and at 2, in milliseconds
  expect(firstSharpness(PHONE, 3, 5)).toBe(2);
  expect(firstSharpness(PHONE, 6, 6)).toBe(2);
  const between = firstSharpness(PHONE, 7, 13);
  expect(between).toBeGreaterThan(1.25);
  expect(between).toBeLessThan(2);
  expect(firstSharpness(PHONE, 11, 11)).toBe(1.25);
});

test("the extras come one by one when the picture is sharp, and a strong phone gets all of them", () => {
  const sharpness = keepSharp({ ...PHONE, start: 1.25 }),
    steps: string[] = [];
  sharpness.offer(5);
  for (let t = 0; t < 30_000; t += SCREEN)
    if (sharpness.frame(SCREEN) === "change") steps.push(`${sharpness.now().toFixed(2)} ${sharpness.shown()}`);
  expect(steps).toEqual(["1.56 0", "1.95 0", "2.00 0", "2.00 1", "2.00 2", "2.00 3", "2.00 4", "2.00 5"]);
});

test("when pictures come late the extras leave first, and only then the picture gets softer", () => {
  const sharpness = keepSharp({ ...PHONE, start: 2 }),
    steps: string[] = [];
  sharpness.offer(2);
  for (let t = 0; t < 6000; t += SCREEN) sharpness.frame(SCREEN);
  expect(sharpness.shown()).toBe(2);
  for (let i = 0; i < 24; i++)
    if (sharpness.frame(40) === "change") steps.push(`${sharpness.now().toFixed(2)} ${sharpness.shown()}`);
  expect(steps).toEqual(["2.00 1", "2.00 0", "1.60 0", "1.28 0"]);
});

test("a phone that cannot carry an extra stops trying, so nothing comes and goes for ever", () => {
  const sharpness = keepSharp({ ...PHONE, start: 2 });
  sharpness.offer(5);
  let changes = 0,
    late = 0;
  for (let t = 0; t < 300_000;) {
    const ms = sharpness.shown() ? 2 * SCREEN : SCREEN;
    t += ms;
    if (ms > SCREEN) late++;
    if (sharpness.frame(ms) === "change") changes++;
  }
  expect(sharpness.shown()).toBe(0);
  expect(sharpness.now()).toBe(2);
  expect(changes, "three tries, each in and out again").toBe(6);
  expect(late, "pictures that came late in five minutes").toBeLessThan(20);
});

test("a failed try costs only what was tried, and the picture keeps the sharpness it had", () => {
  const sharpness = keepSharp({ ...PHONE, start: 1.25 });
  while (sharpness.now() === 1.25) sharpness.frame(SCREEN);
  // Right after the try the phone is busy for a moment: 20 late pictures
  for (let i = 0; i < 20; i++) sharpness.frame(40);
  expect(sharpness.now()).toBe(1.25);
});
