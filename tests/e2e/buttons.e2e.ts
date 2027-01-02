import type { Locator, Page } from "@playwright/test";
import { lowest } from "./contrast";
import { bringUp, expect, jumpTo, solid, test } from "./site";

/** The colours and lines of a button. Not its movement: with less motion there is none, and every state has to be seen then too */
const look = (button: Locator) =>
  button.evaluate(async (e) => {
    // Asking for them also begins a change of colour that is due
    await Promise.allSettled(e.getAnimations().map((a) => a.finished));
    const s = getComputedStyle(e);
    return [s.color, s.backgroundColor, s.boxShadow, s.outlineStyle].join(" | ");
  });

/** The three best projects turn by themselves every 8 seconds. On a busy computer the mouse would then be on another button than the one looked at. */
const standStill = (page: Page) => page.getByRole("button", { name: "Stop turning" }).click();

/** Every state of one button: no two look the same, and its words can be read in all of them */
async function eachStateIsClear(page: Page, name: string, at: string, last: "busy" | "chosen" | "none", words = true) {
  await test.step(name, async () => {
    const button = page.locator(at).first();
    const seen = new Map<string, string>();
    const note = async (state: string, el = button, where = at) => {
      let now = "";
      // The browser may hear of the mouse a moment later, so it asks again
      await expect
        .poll(async () => seen.get((now = await look(el))), {
          message: `${name}: "${state}" looks exactly like the state named here, so nobody sees the change. A stronger rule in another style file may hide it`,
          timeout: 3000,
        })
        .toBeUndefined();
      seen.set(now, state);
      if (words)
        expect(
          await lowest(page, where),
          `${name}: its words are hard to read in the state "${state}"`,
        ).toBeGreaterThan(4.5);
    };
    // Where the menu brings a visitor: in the 3D world a part is fully there only at its own place
    await jumpTo(page, at.split(" ")[0] ?? "");
    const top = (await button.boundingBox())?.y ?? 0;
    if (top < 80 || top > 740) await bringUp(button);
    await page.mouse.move(1, 1);
    await expect.poll(() => solid(button), `${name}: it never comes up fully`).toBe(1);
    await note("rest");
    // After a key the browser draws its mark, as for somebody who came with Tab
    await page.keyboard.press("Shift");
    await button.focus();
    await note("keyboard");
    await button.blur();
    // Not hover(): that scrolls the page when something is in the way for a moment
    const box = (await button.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    if (await page.evaluate(() => matchMedia("(hover: hover)").matches)) await note("mouse");
    if (last === "chosen") {
      const chosen = at.replace('"false"', '"true"');
      await note("chosen", page.locator(chosen).first(), chosen);
    }
    if (last === "busy") {
      await button.evaluate((e) => e.setAttribute("aria-disabled", "true"));
      await note("busy");
      await button.evaluate((e) => e.removeAttribute("aria-disabled"));
    }
    await page.mouse.down();
    await note("pressed");
    // Let go beside it, so that nothing is pressed
    await page.mouse.move(1, 1);
    await page.mouse.up();
  });
}

const row = (place: string) => `${place} > button[aria-pressed="false"]`;

for (const device of ["weak", "strong"] as const)
  test.describe(`on a ${device} device`, () => {
    // Tall enough, so that the folds under the projects do not lie on the guide at the bottom
    test.use({ device, viewport: { width: 1280, height: 900 } });
    test("every state of a button looks different and can be read", async ({ page }) => {
      await page.goto("/");
      await eachStateIsClear(page, "main button", "#intro .btn-main", "busy");
      await eachStateIsClear(page, "second button", "#intro .btn-second", "busy");
      await eachStateIsClear(page, "gold line", "#projects .more-work > summary", "busy");
      await eachStateIsClear(page, "round button", "#projects .sw .btn-round", "busy", false);
    });
    test("every state in a row of choices looks different and can be read", async ({ page }) => {
      await page.goto("/");
      await standStill(page);
      await eachStateIsClear(page, "my best projects", row("#projects .sw-tabs"), "chosen");
      await eachStateIsClear(page, "the jobs in the harbour", row("#skills .hb-roles"), "chosen");
      await eachStateIsClear(page, "the three systems", row("#graph .fl-tabs"), "chosen");
    });
  });

/** The colours of a thing and of everything in it */
const colours = (thing: Locator) =>
  thing.evaluate((e) =>
    [e, ...e.querySelectorAll("*")]
      .map((n) => getComputedStyle(n))
      .map((s) => s.color + s.backgroundColor + s.filter)
      .join(),
  );

async function aPressIsSeen(page: Page, name: string, at: string) {
  await test.step(name, async () => {
    const thing = page.locator(at).first();
    if (!/^(header|\.gu)/.test(at)) await bringUp(thing);
    await expect.poll(() => solid(thing)).toBe(1);
    const before = await colours(thing);
    const box = (await thing.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect.poll(() => colours(thing), `${name}: nobody sees that it was pressed`).not.toBe(before);
    await page.mouse.move(1, 1);
    await page.mouse.up();
  });
}

test.describe("with a finger", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("a press can be seen on every button", async ({ page }) => {
    await page.goto("/");
    await eachStateIsClear(page, "main button", "#intro .btn-main", "busy");
    await eachStateIsClear(page, "second button", "#intro .btn-second", "busy");
    await eachStateIsClear(page, "gold line", "#projects .more-work > summary", "busy");
    await standStill(page);
    await eachStateIsClear(page, "my best projects", row("#projects .sw-tabs"), "chosen");
  });
  test("a press can be seen on everything with a look of its own", async ({ page }) => {
    await page.goto("/");
    await aPressIsSeen(page, "the menu button", "header .menu-button");
    await aPressIsSeen(page, "the next question", ".gu .gu-next");
    await aPressIsSeen(page, "a port of the voyage", ".vy-port");
    await aPressIsSeen(page, "a stop of a system", "#graph li button");
    await aPressIsSeen(page, "a way to write to me", "#contact .contact-link");
    await page.goto("/blog");
    await aPressIsSeen(page, "the card of a post", ".post-card a");
  });
});

test("every state of a fold of words looks different and can be read", async ({ page }) => {
  await page.goto("/projects/intentflow");
  await eachStateIsClear(page, "the full story", "main .fold-words > summary", "none");
});
