import { expect, jumpTo, landsOn, MENU, test } from "./site";

for (const [name, id] of MENU) {
  test.describe(`the link to ${name}`, () => {
    test("lands when opened directly", async ({ page }) => {
      await page.goto(`/#${id}`);
      await landsOn(page, id);
    });
    test("lands from the menu on the home page", async ({ page }) => {
      await page.goto("/");
      await page.locator("header").getByRole("link", { name, exact: true }).click();
      await landsOn(page, id);
    });
    test("lands from the menu on the blog", async ({ page }) => {
      await page.goto("/blog");
      await page.locator("header").getByRole("link", { name, exact: true }).click();
      await landsOn(page, id);
    });
  });
}

test.describe("without the glide", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("a section stays in place when a part above it grows late", async ({ page }) => {
    await page.goto("/#skills");
    // Growing before the page has arrived proves nothing: the browser would still correct its course
    await expect.poll(() => page.locator("#skills").evaluate((e) => Math.round(e.getBoundingClientRect().top)), { intervals: [50] }).toBe(80);
    await page.locator("#projects").evaluate((above) => {
      // Chrome keeps the page still by itself when something above grows. Safari does not, so this does without.
      document.documentElement.style.overflowAnchor = "none";
      above.style.paddingBottom = "600px";
    });
    await landsOn(page, "skills");
  });
});

test("the buttons in the opening land on their sections", async ({ page }) => {
  for (const [name, id] of [["View projects", "projects"], ["Contact", "contact"]]) {
    await page.goto("/");
    await page.locator("#intro").getByRole("link", { name, exact: true }).click();
    await landsOn(page, id);
  }
});

test("the back link of a project lands on Projects", async ({ page }) => {
  await page.goto("/projects/cimba");
  await page.getByRole("navigation", { name: "Page" }).getByRole("link", { name: "Projects", exact: true }).click();
  await landsOn(page, "projects");
});

test("the address and the menu follow the reader", async ({ page }) => {
  await page.goto("/");
  for (const [name, id] of MENU.slice(0, 4)) {
    await jumpTo(page, `#${id}`);
    await expect(page).toHaveURL(new RegExp(`/#${id}$`));
    await expect(page.locator("header").getByRole("link", { name, exact: true })).toHaveAttribute("aria-current", "location");
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(page).toHaveURL(/\/$/);
});
