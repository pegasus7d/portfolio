import { expect, test } from "bun:test";
import { isMorning } from "@/components/lighthouse/last-light";

const button = { top: 360, bottom: 408 },
  box = { top: 180, bottom: 620 };

test("the lamp goes out only while somebody can see it and the button that takes its light", () => {
  expect(isMorning(300, button, box, false, 900), "A wide screen: the lamp stands beside the box").toBe(true);
  expect(isMorning(950, button, box, false, 900), "The lamp is below the screen").toBe(false);
  expect(isMorning(300, { top: 880, bottom: 928 }, box, false, 900), "The button has not come in yet").toBe(false);
});

test("on an upright screen the lamp waits until the box no longer hides it", () => {
  expect(isMorning(400, button, box, true, 900)).toBe(false);
  expect(isMorning(700, button, box, true, 900)).toBe(true);
  expect(isMorning(850, button, box, true, 900), "The lamp is behind the guide bar").toBe(false);
});
