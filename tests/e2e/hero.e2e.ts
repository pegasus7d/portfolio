import type { Page } from "@playwright/test";
import { expect, jumpTo, landsOn, resizeTo, scrollToY, test } from "./site";

/** Once the map is up, the words and buttons of the opening must be gone: they once stayed on top of the map */
async function openingIsGone(page: Page, when: string) {
  for (const part of ["h1", ".steer-hint", ".hl-box"])
    await expect(page.locator(`#intro ${part}`), `${part} is still on top of the map ${when}`).toBeHidden();
  // by class: the results of the flight are pictures of words, hidden from a screen reader
  for (const stop of await page.locator("[data-stop]").all())
    await expect(stop, `A result of the flight is still on top of the map ${when}`).toBeHidden();
}

test("the opening is gone once the map is up, however you get there", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#intro h1")).toBeVisible();
  await expect(page.getByRole("button", { name: "Work highlights" })).toBeVisible();
  await jumpTo(page, "#about");
  await landsOn(page, "about");
  await openingIsGone(page, "after scrolling");

  await page.reload();
  await landsOn(page, "about");
  await openingIsGone(page, "after a reload");

  await page.locator("header").getByRole("link", { name: "Blog", exact: true }).click();
  await expect(page).toHaveURL(/\/blog$/);
  await page.goBack();
  await landsOn(page, "about");
  await openingIsGone(page, "after the back button");

  await resizeTo(page, 1100, 700);
  await jumpTo(page, "#about");
  await openingIsGone(page, "after the window changed size");
});

test("the opening is gone when the map is opened by a link", async ({ page }) => {
  await page.goto("/#about");
  await openingIsGone(page, "when opened by a link");
});

test("the opening stays gone when React swaps its parts for new ones", async ({ page }) => {
  await page.goto("/#about");
  // by class: whatever the opening is made of, all of it has to go
  const parts = page.locator("#intro [data-intro], #intro [data-ends]");
  await expect(parts).toHaveCount(4);
  for (const part of await parts.all()) await expect(part).toBeHidden();
  // A new element has none of the styles that an animation wrote on the old one
  await parts.evaluateAll((all) => {
    for (const old of all) {
      const fresh = document.importNode(old, true);
      fresh.removeAttribute("style");
      old.replaceWith(fresh);
    }
  });
  for (const part of await parts.all())
    await expect(
      part,
      "A new part of the opening shows on top of the map. What is visible must come from the section, see components/lighthouse/flight.ts",
    ).toBeHidden({ timeout: 1000 });
});

test("the opening comes back at the top of the page", async ({ page }) => {
  await page.goto("/#about");
  await openingIsGone(page, "when opened by a link");
  // A real key, because after a link the page holds its place until the visitor does something
  await page.keyboard.press("Home");
  await expect(page.locator("#intro h1")).toBeVisible();
  await expect(page.getByRole("button", { name: "Work highlights" })).toBeVisible();
});

test("the hint about the stars and the highlights button leave each other room at every width", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Work highlights" })).toBeVisible();
  // The plain picture of these tests cannot be steered and hides the hint. Its place is the same as in the 3D world
  await page.addStyleTag({ content: "#intro .steer-hint.hero-hint { display: block; }" });
  for (const width of [390, 560, 639, 640, 700, 760, 768]) {
    await resizeTo(page, width, 800);
    const room = await page.locator("#intro").evaluate((intro) => {
      // by class: the hint is only for people who see the stars
      const hint = intro.querySelector(".hero-mouse"),
        button = intro.querySelector(".hl-button")?.getBoundingClientRect();
      if (!hint || !button) return "one of them is not there";
      const words = document.createRange();
      words.selectNodeContents(hint);
      const { left, right, top, bottom, width } = words.getBoundingClientRect();
      if (!width) return "the hint has no place";
      return Math.round(Math.max(button.left - right, left - button.right, button.top - bottom, top - button.bottom));
    });
    expect(room, `They touch in a window ${width} wide. See .hero-hint in hero.css.`).toBeGreaterThanOrEqual(16);
  }
});

test("the highlights button opens the list, and Escape closes it", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Work highlights" });
  await button.click();
  await expect(page.getByRole("region", { name: "Work highlights" }).getByRole("listitem")).toHaveCount(7);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("region", { name: "Work highlights" })).toBeHidden();
  await expect(button).toBeFocused();
});

test("all seven results of the list can be reached at every size, and one sees when the list goes on", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Work highlights" }).click();
  const box = page.getByRole("region", { name: "Work highlights" }),
    list = box.getByRole("list"),
    last = list.getByRole("listitem").last();
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
    [714, 900],
    [1024, 600],
    [1300, 480],
    [1440, 900],
  ] as const) {
    await resizeTo(page, width, height);
    const size = `in a window of ${width} x ${height}`;
    await list.focus();
    await page.keyboard.press("Home");
    await expect(list.getByRole("listitem").first()).toBeInViewport({ ratio: 0.95 });
    const goesOn = await list.evaluate((el) => el.scrollHeight - el.clientHeight > 8);
    expect(goesOn && width === 390, "On a usual phone all seven should stand there at once").toBe(false);
    await expect(list, `The list goes on ${size}, and nobody sees it`).toHaveCSS(
      "mask-image",
      goesOn ? /gradient/ : "none",
    );
    await page.keyboard.press("End");
    await expect(last, `The last result cannot be reached ${size}`).toBeInViewport({ ratio: 0.95 });
    await expect(list, `The end of the list is still faded ${size}`).toHaveCSS("mask-image", "none");
  }
});

test.describe("the opening on an upright phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  /** How much can be seen of the first words, and of the result that is on show, from 0 to 1 */
  const seen = (page: Page) =>
    page.evaluate(() => {
      const look = getComputedStyle(document.getElementById("intro") ?? document.body),
        much = (name: string) => Number(look.getPropertyValue(name));
      return { first: much("--intro"), result: Math.max(much("--stop-1"), much("--stop-2"), much("--stop-3")) };
    });
  test("the first words leave before the lamp is there, and no long way is without words", async ({ page }) => {
    await page.goto("/");
    const way = await page.evaluate(() => (document.getElementById("intro")?.offsetHeight ?? 0) - window.innerHeight);
    await scrollToY(page, way * 0.07);
    await expect
      .poll(
        () => seen(page),
        "The name and the buttons lie on the lamp. See UPRIGHT in components/lighthouse/results.ts.",
      )
      .toMatchObject({ first: 0 });
    // Just after one result and just before the next: here nothing was told, and the tower hardly moved
    for (const at of [0.17, 0.31, 0.4, 0.55, 0.63, 0.77]) {
      await scrollToY(page, way * at);
      await expect
        .poll(async () => (await seen(page)).result, `No words at ${at} of the opening. See UPRIGHT in results.ts.`)
        .toBeGreaterThan(0.3);
    }
  });
});
