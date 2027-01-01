import { lowest } from "./contrast";
import { expect, PROJECTS, test } from "./site";

/** Every project page is on board that project's ship. The words lie on the picture, so they must be easy to read there. */
for (const [device, width, height, shape] of [
  ["a computer", 1440, 900, "wide"],
  ["a low window", 1366, 768, "wide"],
  ["an upright tablet", 768, 1024, "tall"],
  ["a phone", 390, 844, "tall"],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ viewport: { width, height } });
    test("every project shows its own ship, and its words can be read on it", async ({ page }) => {
      for (const path of PROJECTS) {
        const slug = path.replace("/projects/", "");
        await page.goto(path);
        const picture = page.getByRole("img", { name: /^The deck of the .* ship at night/ });
        await expect
          .poll(() => picture.evaluate((e) => (e instanceof HTMLImageElement && e.naturalWidth ? e.currentSrc : "")), {
            message: `The ship of ${slug} did not arrive. Make its pictures with: bun run render:sizes`,
          })
          .toContain(`/world/${slug}-${shape}-`);
        // by class: the words at the top of the page have no name of their own
        const contrast = await lowest(page, ".ab-words");
        expect(
          contrast,
          `Words of ${slug} lie on something too bright. See CLEAR in scripts/render/places.mjs`,
        ).toBeGreaterThan(4.5);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
          `${slug} is wider than the screen`,
        ).toBeLessThanOrEqual(0);
      }
    });
  });
}

test("someone who asked for less motion gets still lamps", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/integrations");
  // by class: the light of a lamp is a drawing
  await expect(page.locator(".ab-flame")).toHaveCSS("animation-name", "none");
});
