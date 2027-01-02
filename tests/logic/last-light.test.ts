import { expect, test } from "bun:test";
import { theKeeper } from "@/components/lighthouse/last-light";

const WIDE = {
  lamp: 300,
  button: { top: 360, bottom: 408 },
  box: { top: 180, bottom: 620 },
  upright: false,
  high: 900,
  step: 0.1,
};
/** After how many seconds the lamp goes out while nothing moves. Undefined when it burns on for ten. */
function goesOut(now: Partial<typeof WIDE>) {
  const keeper = theKeeper();
  for (let i = 1; i <= 100; i++) if (keeper({ ...WIDE, ...now })) return i / 10;
  return undefined;
}

test("the lamp goes out after both have been seen for a moment: the lamp, and the button that takes its light", () => {
  expect(goesOut({})).toBeCloseTo(1, 0);
  expect(goesOut({ upright: true, lamp: 700 }), "Below the box of a phone").toBeCloseTo(1, 0);
  expect(goesOut({ button: { top: 880, bottom: 928 } }), "The button has not come in yet").toBeUndefined();
});

test("where the lamp cannot be seen, the button is lit anyway soon after the page rests", () => {
  expect(goesOut({ upright: true, lamp: 400 }), "The box hides the tower").toBeCloseTo(1.3, 0);
  expect(goesOut({ upright: true, lamp: 850 }), "The guide bar hides it").toBeCloseTo(1.3, 0);
  expect(goesOut({ lamp: 950 }), "It is below the screen").toBeCloseTo(1.3, 0);
  // While somebody scrolls on, the lamp may still come into view
  const keeper = theKeeper();
  for (let top = 700; top > 200; top -= 10)
    expect(keeper({ ...WIDE, upright: true, lamp: 400, button: { top, bottom: top + 48 } }), `At ${top}`).toBe(false);
});

test("somebody who has passed the button finds the lamp out already", () => {
  expect(goesOut({ lamp: -50, button: { top: 10, bottom: 58 } })).toBe(0.1);
});
