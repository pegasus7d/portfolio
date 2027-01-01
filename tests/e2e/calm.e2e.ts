import { CHAPTERS } from "@/lib/journey";
import { bringUp, demoOn, expect, PAGES, playUntil, test } from "./site";

/** For visitors who asked their device for less motion: nothing moves by itself, and nothing stays hidden */
test.use({ contextOptions: { reducedMotion: "reduce" } });

test("every chapter of the home page can be read, and nothing starts by itself", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#intro dl")).toBeVisible();
  await expect(page.getByRole("button", { name: /trip/ })).toHaveCount(0);
  for (const { id } of CHAPTERS.slice(1)) {
    const parts = page.locator(`#${id} > :not([aria-hidden=true])`);
    await expect(parts.first()).toBeVisible();
    const faint = await parts.evaluateAll((all) => all.filter((e) => Number(getComputedStyle(e).opacity) < 1).length);
    expect(
      faint,
      `Parts of #${id} wait for an entrance that never comes. Use whenMotionAllowed() from lib/gsap.ts.`,
    ).toBe(0);
  }
  const boat = page.getByRole("slider", { name: "Sail through my career" });
  await bringUp(boat);
  await expect(boat, "The boat should wait at the last job").toHaveValue("3");
});

test("a port is reached at once", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "IIT Kharagpur" }).click();
  await expect(page.getByRole("slider", { name: "Sail through my career" })).toHaveValue("0", { timeout: 300 });
});

test("a demo still plays to its end", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/intentflow");
  await page.getByRole("button", { name: "Play it for me" }).click();
  await playUntil(
    page,
    40,
    () =>
      demoOn(page)
        .getByText(/^What this means/)
        .isVisible(),
    "The demo never got to its end.",
  );
});

/**
 * The words and the structure of every page, as a screen reader gets them, down to each number. Pictures of
 * the page would also fail when only the drawing of letters changes, after an update of the browser or the Mac.
 * After changing words on purpose: bun run test:e2e calm --update-snapshots, then read the difference in git.
 */
for (const path of PAGES) {
  test(`the words and structure of ${path} are as agreed`, async ({ page }) => {
    // A demo that counts by itself, like the render farm, is read at its beginning, also on a slow computer
    await page.addInitScript(() => {
      Object.assign(window, { setInterval: () => 0 });
    });
    await page.goto(path);
    // Everything that is folded away on a page belongs to it too. The demos on the home page have their own tests.
    // by class: only the folds with more to read, and not the ones that belong to a demo
    await page.locator("details.full-story, details.hb-more").evaluateAll((all) => {
      for (const d of all) d.setAttribute("open", "");
    });
    // The menu and the footer are the same everywhere, so only the home page keeps them
    const part = page.locator(path === "/" ? "body" : "main");
    let words = "";
    await expect
      .poll(async () => {
        const before = words;
        words = await part.ariaSnapshot();
        return words === before;
      }, "The page never stops changing, although this visitor asked for less motion")
      .toBe(true);
    expect(words.replace(/\n- alert.*/, "")).toMatchSnapshot(
      `${path === "/" ? "home" : path.slice(1).replaceAll("/", "-")}.txt`,
    );
  });
}
