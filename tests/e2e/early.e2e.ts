import type { Page } from "@playwright/test";
import { expect, scrollToY, test } from "./site";

/** The page can be seen, and its code is still on the way, as on a phone connection. Every rule by itself: tests/logic/early-press.test.ts */
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

/** Opens a page without its code. Gives back the way to let the code arrive */
async function stillAsleep(page: Page, path = "/") {
  let arrive = () => {};
  const code = new Promise<void>((done) => {
    arrive = done;
  });
  await page.route("**/_next/static/**/*.js", async (route) => {
    await code;
    await route.continue();
  });
  await page.goto(path, { waitUntil: "commit" });
  return arrive;
}
/** Does the button still look as under a finger, when the finger is gone and its own colour has faded? */
async function looksPressed(page: Page, name: string) {
  const button = page.getByRole("button", { name });
  await expect.poll(() => button.evaluate((el) => el.matches(":active"))).toBe(false);
  return button.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((fading) => fading.finished));
    const pressed = document.createElement("i");
    pressed.style.background = "var(--pressed)";
    el.append(pressed);
    const same = getComputedStyle(el).backgroundColor === getComputedStyle(pressed).backgroundColor;
    pressed.remove();
    return same;
  });
}

test("a press on the menu before the page is awake shows at once, and opens it once", async ({ page }) => {
  const arrive = await stillAsleep(page);
  await page.getByRole("button", { name: "Open menu" }).tap();
  expect(await looksPressed(page, "Open menu"), "Nothing shows that the press was felt. See button[data-felt]").toBe(
    true,
  );
  arrive();
  await expect(page.locator("#mobile-menu"), "The press was lost. See lib/early-press.ts").toBeVisible();
  await expect(page.getByRole("button", { name: "Close menu" }).last()).not.toHaveAttribute("data-felt");
  // Done twice it would be shut again
  await expect
    .poll(
      () => page.locator("#mobile-menu").evaluate((el) => getComputedStyle(el).opacity),
      "The menu does not stay open",
    )
    .toBe("1");
});

for (const [name, path] of [
  ["Work highlights", "/"],
  ["Take the trip", "/"],
  ["Where have I worked?", "/"],
  ["Backend", "/#skills"],
  ["Play it for me", "/projects/integrations"],
] as const)
  test(`"${name}" shows that it was pressed before the page is awake`, async ({ page }) => {
    await stillAsleep(page, path);
    await page.getByRole("button", { name }).tap();
    await expect(page.getByRole("button", { name })).toHaveAttribute("data-felt");
    expect(await looksPressed(page, name), `"${name}" looks as if nothing had happened. See button[data-felt]`).toBe(
      true,
    );
  });

test("a press before the page is awake is forgotten when the visitor scrolls on", async ({ page }) => {
  const arrive = await stillAsleep(page);
  await page.getByRole("button", { name: "Open menu" }).tap();
  await scrollToY(page, 400);
  arrive();
  await expect(page.getByRole("button", { name: "Open menu" })).not.toHaveAttribute("data-felt");
  // by class: the line of the guide is a drawing, and gets the place of its boat as soon as React has the page
  await expect.poll(() => page.locator(".gu-line").getAttribute("style")).toContain("--at");
  await expect(page.locator("#mobile-menu")).toBeHidden();
});
