import type { Page } from "@playwright/test";
import { apart, look, lookAtParts, prepare, readable, steady } from "@/scripts/scroll/look.mjs";
import { CHAPTERS } from "@/lib/journey";
import { expect, jumpTo, landsOn, needsChip, resizeTo, scrollToY, test } from "./site";
import { worldIs } from "./world";

/** Where things stand on the 3D page. For pictures of every stop: bun run scroll */
const STOPS = CHAPTERS.slice(1).map((c) => c.id);
const SIZES = [
  [390, 844, "a phone"],
  [320, 640, "a small phone"],
  [844, 390, "a phone turned sideways"],
  [768, 1024, "an upright tablet"],
  [1024, 768, "a tablet"],
  [1300, 860, "a laptop"],
  [1024, 600, "a low window"],
  [1920, 1080, "a large screen"],
] as const;

const open = async (page: Page) => {
  await needsChip(page);
  await steady(page);
  await page.goto("/");
  await worldIs(page, "drawn");
  await prepare(page);
};

for (const [i, [width, height, name]] of SIZES.entries()) {
  test.describe(`${name}, ${width}x${height}`, () => {
    const touch = width < 1200;
    test.use({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    test("every chapter can be read where a link stops, and there is always something to read", async ({ page }) => {
      test.setTimeout(60_000);
      await open(page);
      const pairs: unknown[] = [];
      // Every second size comes from below: the way there may make no difference
      for (const id of i % 2 ? STOPS.toReversed() : STOPS) {
        await jumpTo(page, `#${id}`);
        await worldIs(page, "afloat");
        // The world sails there first, and the lamp turns. A word under the bar or over another one never becomes right.
        // Words fade in when they arrive. A screen without words would have nothing wrong either, so first they have to be there.
        await expect.poll(() => readable(page), `Nothing can be read at #${id}`).toBeGreaterThan(4);
        // Parts above may still grow on a busy computer, so each look begins with the jump. That a link holds its place is tested in links.e2e.ts.
        await expect
          .poll(
            async () => {
              await jumpTo(page, `#${id}`);
              return (await look(page, { rest: true })).wrong.map((w) => w.filter(Boolean).join(" | "));
            },
            {
              message: `At #${id} these words cannot be read well on ${name}. See components/world/scene.css for places and rest() in components/lighthouse/world/world.ts for the camera.`,
              intervals: [300, 700, 1000],
            },
          )
          .toEqual([]);
        await expect
          .poll(() => lookAtParts(page, pairs, id, { rest: true }), {
            message: `At #${id} a logo, a picture or a button is covered on ${name}.`,
            intervals: [300, 700, 1000],
          })
          .toEqual([]);
        // The second stop of the trip: the card, where it does not fit on the first screen
        const card = await page.locator(`#${id}`).evaluate((el) => {
          const card = el.querySelector("[data-rest]"),
            r = card?.getBoundingClientRect(),
            before = card?.previousElementSibling;
          return (
            window.scrollY +
            (r && r.bottom > window.innerHeight - 80
              ? r.top - (before?.role === "group" ? before.clientHeight + 16 : 0) - 80
              : 0)
          );
        });
        await scrollToY(page, card);
        await expect.poll(() => readable(page), `Nothing can be read at the card of #${id}`).toBeGreaterThan(2);
        await lookAtParts(page, pairs, `${id}, the card`);
      }
      // on purpose: a phone turned sideways is too low for some cards, and shows them in two turns
      if (height >= 500)
        expect(
          apart(pairs),
          "The map and its card, or the buttons and what they change, are not whole on the screen together. See components/world/scene.css.",
        ).toEqual([]);
      const from = await page.locator("#about").evaluate((el) => el.getBoundingClientRect().top + window.scrollY),
        to = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      let empty = 0,
        longest = 0;
      for (let y = from; y <= to; y += height / 4) {
        await scrollToY(page, y);
        // Words fade in when they arrive, so an empty screen gets a moment
        let words = 0;
        for (let look = 0; look < 60 && !words; look++) words = await readable(page);
        empty = words ? 0 : empty + 1 / 4;
        longest = Math.max(longest, empty);
      }
      expect(
        longest,
        "So many screens in a row have no words, only water. Bring the chapters closer together in components/world/scene.css.",
      ).toBeLessThanOrEqual(1);
    });
  });
}

test("the Next button stops where the links stop", async ({ page }) => {
  await open(page);
  const guide = page.getByRole("complementary", { name: "Your guide through this page" });
  for (const { id, question } of CHAPTERS.slice(1)) {
    await guide.getByRole("button", { name: question }).click();
    await landsOn(page, id);
  }
  await page.getByRole("button", { name: "Back to the start" }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("a window that changes size keeps the reader in the same place", async ({ page }) => {
  await open(page);
  const past = () =>
    page.locator("#skills").evaluate((el: HTMLElement) => (80 - el.getBoundingClientRect().top) / el.offsetHeight);
  for (const deep of [0, 0.4]) {
    await resizeTo(page, 390, 844);
    await scrollToY(
      page,
      await page
        .locator("#skills")
        .evaluate(
          (el: HTMLElement, k) => el.getBoundingClientRect().top + window.scrollY - 80 + k * el.offsetHeight,
          deep,
        ),
    );
    await expect.poll(past).toBeCloseTo(deep, 1);
    for (const [width, height] of [
      [844, 390],
      [390, 844],
      [1300, 700],
    ] as const) {
      await resizeTo(page, width, height);
      await expect
        .poll(
          past,
          "The page got another height and took the reader to another chapter. See components/journey/hold.ts.",
        )
        .toBeCloseTo(deep, 1);
    }
  }
});
