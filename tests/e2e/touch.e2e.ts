import type { Page } from "@playwright/test";
import { expect, PAGES, test } from "./site";

/** Text, buttons and links that stick out of the screen, and are not in a row that can be swiped */
const tooWide = (page: Page) =>
  page.evaluate(() => {
    const swiped = (e: Element) => {
      for (let p = e.parentElement; p; p = p.parentElement)
        if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth) return true;
      return false;
    };
    const out = [...document.querySelectorAll("h1, h2, h3, h4, p, li, a, button, input, summary, dt, dd, img, video")]
      .filter((e) => {
        if (
          e.closest("[aria-hidden=true]") ||
          !e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ||
          e.matches(".skip-to-content")
        )
          return false;
        const box = e.getBoundingClientRect();
        return box.width > 1 && (box.right > window.innerWidth + 1 || box.left < -1) && !swiped(e);
      })
      .map((e) => `${e.tagName.toLowerCase()} "${e.textContent.trim().slice(0, 40)}"`);
    if (document.documentElement.scrollWidth > window.innerWidth)
      out.push("the page itself, which can be pushed sideways");
    return out;
  });

for (const width of [390, 320]) {
  test.describe(`touch mode, ${width} px wide`, () => {
    test.use({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

    for (const path of PAGES) {
      test(`nothing on ${path} is wider than the screen`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator("h1").first()).toBeVisible();
        await expect.poll(() => tooWide(page), "These stick out of a phone screen").toEqual([]);
      });
    }

    test("the name is centred in the menu bar, and the menu opens and closes", async ({ page }) => {
      await page.goto("/");
      const off = await page.locator("header nav").evaluate((bar) => {
        const name = bar.querySelector("a[href='/']"),
          words = document.createRange();
        if (!name) throw new Error("The menu bar has no name");
        words.selectNodeContents(name);
        const a = words.getBoundingClientRect(),
          b = bar.getBoundingClientRect();
        return Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2);
      });
      expect(off, "The name is not in the middle of the menu bar").toBeLessThanOrEqual(2);
      await page.getByRole("button", { name: "Open menu" }).tap();
      await expect(page.locator("#mobile-menu")).toBeVisible();
      await expect.poll(() => tooWide(page)).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(page.locator("#mobile-menu")).toBeHidden();
    });
  });
}
