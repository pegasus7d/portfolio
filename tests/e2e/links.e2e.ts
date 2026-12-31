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

test("every section is seen after a jump, also when the page got shorter on the way", async ({ page }) => {
  await page.goto("/");
  for (const id of ["about", "projects", "skills", "graph"]) {
    await jumpTo(page, `#${id}`);
    await expect(page.locator(`#${id} h2`).first(), `#${id} stays invisible after a jump to it. See hooks/useEntrance.ts.`).toBeVisible();
    await expect.poll(() => page.locator(`#${id} h2`).first().evaluate((el) => { let seen = 1; for (let e: Element | null = el; e; e = e.parentElement) seen *= Number(getComputedStyle(e).opacity); return seen; }), `#${id} stays invisible after a jump to it. See hooks/useEntrance.ts.`).toBe(1);
  }
});

test.describe("on a phone, without the glide", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, contextOptions: { reducedMotion: "reduce" } });
  test("someone who uses the keyboard always sees where they are", async ({ page }) => {
    await page.goto("/#about");
    await landsOn(page, "about");
    const hidden = new Set<string>();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const lost = await page.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        const el = document.activeElement,
          // by class: this is about what lies over the page, not about what it says
          bar = document.querySelector(".gu")?.getBoundingClientRect(), menu = document.querySelector("header nav")?.getBoundingClientRect();
        if (!el || !bar || !menu || !el.closest("main") || el.closest("#intro")) return "";
        const { top, bottom } = el.getBoundingClientRect(), middle = (top + bottom) / 2;
        return middle > bar.top || middle < menu.bottom ? (el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 40) : "";
      });
      if (lost) hidden.add(lost);
    }
    expect([...hidden], "Someone who uses the keyboard cannot see where they are. See scroll-padding in components/journey/guide.css.").toEqual([]);
  });
});
