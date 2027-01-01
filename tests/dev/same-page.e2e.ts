import { expect, PAGES, readDown, test } from "@/tests/e2e/site";

/**
 * The server sends a finished page, and React takes it over in the browser. Both have to make the same page. If they do not,
 * React says so, but only on the development server: on the built site it is silent, and a part can flicker or lose its style.
 * `test` from site.ts fails on every such message, so each test only has to bring the whole page to life.
 */
for (const device of ["strong", "weak"] as const) {
  test.describe(`on a ${device} device`, () => {
    // A weak one is told apart before React starts: see EARLY in components/world/OneWorld.tsx
    test.use({ device });
    for (const path of PAGES) {
      test(`the server and the browser make the same page of ${path}`, async ({ page }) => {
        await page.goto(path);
        await readDown(page);
        // React leaves a mark on every element it has taken over
        await expect
          .poll(
            () =>
              page
                .locator("main, footer")
                .evaluateAll((all) =>
                  all.every((el) => Object.keys(el).some((key) => key.startsWith("__reactFiber$"))),
                ),
            "React never took over this page",
          )
          .toBe(true);
      });
    }
  });
}
