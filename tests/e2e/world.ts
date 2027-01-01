import type { Locator, Page } from "@playwright/test";
import { expect } from "./site";

/** The 3D world behind the home page, and the glass boxes in front of it. They are drawings, so a test cannot find them by words. */

// by class: a picture behind the page, hidden from a screen reader
const world = (page: Page) => page.locator(".world");
const MODES = { drawn: /^(ready|afloat)$/, afloat: "afloat", flat: "flat" };
/** Waits until the world is "drawn", or "afloat" with its ships as well, or "flat" when it gave up */
export const worldIs = (page: Page, how: keyof typeof MODES) =>
  expect(
    world(page),
    `The 3D world should be ${how}. See setWorldMode() in components/world/orders.ts.`,
  ).toHaveAttribute("data-world", MODES[how], { timeout: 20_000 });
/** Takes the graphics chip away from the world, as a busy phone does */
export const loseTheChip = (page: Page) =>
  world(page)
    .locator("canvas")
    .evaluate((el) => el.dispatchEvent(new Event("webglcontextlost", { cancelable: true })));
/** Waits until the harbour shows its ships on the "sea", or as a "list" */
export const harbourIs = (page: Page, how: "sea" | "list") =>
  // by class: the same words stand in both, only the drawing differs
  expect(page.locator(".hb-stage")).toHaveAttribute("data-mode", how, { timeout: 20_000 });
/** The chest on the shore with the resume in it. It is "new" until somebody has opened the resume, and then "found". */
export const chest = (page: Page) => page.locator("[data-chest]"); // by class: "Resume" in the menu has the same name

/** The glass boxes. Their looks are tested here, and only one of them has a name of its own. */
export const BOXES = {
  career: ".vy-jobs",
  project: ".sw article",
  ranked: ".hb-card",
  system: ".fl-sky",
  contact: "#contact .box",
};
/** The glass of a box, without its words */
export const glassOf = (page: Page, box: string) => page.locator(`${box} > .lit`); // by class: empty layers, only for the look
/** One kind of light on a box, such as "dawn", or "rim" for the beam on its edge */
export const lightOn = (page: Page, box: string, kind: string) => page.locator(`${box} [data-part="${kind}"]`); // by class: these layers have no words either

/** Waits until a part has faded in and has not moved for 300 ms */
export const partIsStill = (part: Locator, what: string) =>
  expect
    .poll(
      () =>
        part.evaluate(async (el) => {
          const now = () => {
            let seen = 1;
            for (let e: Element | null = el; e; e = e.parentElement) seen *= Number(getComputedStyle(e).opacity);
            return { seen, top: Math.round(el.getBoundingClientRect().top) };
          };
          const first = now();
          for (const began = performance.now(); performance.now() - began < 300;) {
            await new Promise(requestAnimationFrame);
            if (Math.abs(now().top - first.top) > 1) return "moving";
          }
          return now().seen > 0.99 ? "still" : "fading in";
        }),
      `${what} never comes to rest`,
    )
    .toBe("still");
