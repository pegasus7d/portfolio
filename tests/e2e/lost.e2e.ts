import { lowest } from "./contrast";
import { expect, test } from "./site";

/** An address that does not exist: the small boat in the fog, and the way home */
const LOST = "/no-such-page";

for (const [device, width, height, shape] of [
  ["a computer", 1440, 900, "wide"],
  ["a small laptop", 1024, 768, "wide"],
  ["an upright tablet", 768, 1024, "tall"],
  ["a phone", 390, 844, "tall"],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ viewport: { width, height } });
    test("the page not found shows the boat, its words can be read, and the button leads home", async ({
      page,
      troubles,
    }) => {
      expect((await page.goto(LOST))?.status()).toBe(404);
      const picture = page.getByRole("img", { name: /^A small red boat/ });
      await expect
        .poll(() => picture.evaluate((e) => (e instanceof HTMLImageElement && e.naturalWidth ? e.currentSrc : "")), {
          message: "The boat in the fog did not arrive. Make its pictures with: bun run render:sizes",
        })
        .toContain(`/world/lost-${shape}-`);
      // by class: the words at the top of the page have no name of their own
      expect(await lowest(page, ".lost-words"), "The beam shines through the words. See docs/WORLD.md").toBeGreaterThan(
        6,
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(
        0,
      );
      await page.getByRole("link", { name: "Back to home" }).click();
      await expect(page).toHaveURL("/");
      // The one page where a 404 is right
      expect(troubles.splice(0).filter((t) => !t.includes("404"))).toEqual([]);
    });
  });
}
