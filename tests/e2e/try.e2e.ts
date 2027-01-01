import { expect, test } from "./site";

/** The page for choosing a look. It goes together with app/try when one look is chosen. */
const LOOKS = [
  ["1", "On deck", "deck"],
  ["2", "Wheelhouse", "wheelhouse"],
  ["3", "At the rail", "rail"],
] as const;

for (const [device, width, height, shape] of [
  ["a computer", 1440, 900, "wide"],
  ["a phone", 390, 844, "tall"],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ viewport: { width, height } });
    test("every look shows its own picture, the words of the project, and the way back", async ({ page }) => {
      for (const [look, name, place] of LOOKS) {
        await page.goto(`/try/ship?look=${look}`);
        await expect(page.getByRole("heading", { level: 1, name: "Integrations" })).toBeVisible();
        await expect(page.getByRole("link", { name: new RegExp(name) })).toHaveAttribute("aria-current", "page");
        await expect(page.getByRole("link", { name: "Harbour", exact: true })).toHaveAttribute("href", "/#skills");
        const picture = page.getByRole("img", { name: /of the Integrations ship/ });
        await expect
          .poll(() => picture.evaluate((e) => (e instanceof HTMLImageElement && e.naturalWidth ? e.currentSrc : "")), {
            message: `The picture of look ${look} did not arrive. Make it with: bun run render:sizes`,
          })
          .toContain(`integrations-${place}-${shape}-`);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
          "The page is wider than the screen",
        ).toBeLessThanOrEqual(0);
      }
    });
  });
}

test("the page for choosing stays out of search engines and out of the list of pages", async ({ page, request }) => {
  await page.goto("/try/ship");
  await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("/try");
});
