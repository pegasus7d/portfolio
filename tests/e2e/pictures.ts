import type { Locator, Page } from "@playwright/test";
import { lowest } from "./contrast";
import { expect, test } from "./site";

/** Screens for pages that begin with a picture of our world, and which of its two shapes belongs there */
const SCREENS = [
  ["a computer", 1440, 900, "wide"],
  ["a low window", 1366, 768, "wide"],
  ["an upright tablet", 768, 1024, "tall"],
  ["a phone", 390, 844, "tall"],
] as const;

/** One test for each of these screens */
export function onEachScreen(
  name: string,
  body: (page: Page, shape: "wide" | "tall", troubles: string[]) => Promise<void>,
) {
  for (const [device, width, height, shape] of SCREENS)
    test.describe(`on ${device}`, () => {
      test.use({ viewport: { width, height } });
      test(name, ({ page, troubles }) => body(page, shape, troubles));
    });
}

/** The right picture has arrived, the words that lie on it can be read, and the page is not wider than the screen */
export async function carriesItsWords(page: Page, picture: Locator, file: string, words: string) {
  await expect
    .poll(() => picture.evaluate((e) => (e instanceof HTMLImageElement && e.naturalWidth ? e.currentSrc : "")), {
      message: `The picture ${file} did not arrive. Make it with: bun run render:sizes`,
    })
    .toContain(`/world/${file}-`);
  expect(
    await lowest(page, words),
    `The words on the picture ${file} are hard to read. See "Detail, and quiet" in docs/WORLD.md`,
  ).toBeGreaterThan(6);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    `The page with ${file} is wider than the screen`,
  ).toBeLessThanOrEqual(0);
}
