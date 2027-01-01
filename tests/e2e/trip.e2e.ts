import type { Page } from "@playwright/test";
import { itemAt } from "@/lib/list";
import { CHAPTERS } from "@/lib/journey";
import { expect, jumpTo, landsOn, playUntil, test } from "./site";

const sailing = (page: Page) => page.locator("html[data-trip-on]"); // by class: the whole page is under way, not one part
const start = async (page: Page) => { await page.goto("/"); await page.getByRole("button", { name: "trip" }).click(); await expect(sailing(page)).toBeAttached(); };
/** The page's own clock runs through the first moments, so a busy computer cannot make this late */
const moving = (page: Page) => playUntil(page, 10, () => page.evaluate(() => window.scrollY > 40), "The trip started, but the page does not move.");

test("the one-minute trip tells every chapter and ends at Contact", async ({ page }) => {
  await page.clock.install();
  await start(page);
  const guide = page.getByRole("complementary", { name: "Your guide through this page" }), words = guide.locator("p");
  for (const { id, say } of CHAPTERS) await playUntil(page, 25, async () => (await words.count()) > 0 && (await words.textContent()) === say, `The trip never told the chapter "${id}".`);
  await playUntil(page, 10, async () => (await sailing(page).count()) === 0, "The trip should end by itself at Contact.");
  await page.clock.resume();
  await landsOn(page, "contact");
  await expect(guide).toContainText("Back to the start");
});

test("the page moves at once when the trip starts, in the opening and further down", async ({ page }) => {
  await page.clock.install();
  await start(page);
  await page.clock.runFor(300);
  expect(await page.evaluate(() => window.scrollY), "The trip stands still after a press. A visitor thinks the button is broken. See pace() in components/journey/trip.ts.").toBeGreaterThan(4);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await jumpTo(page, "#projects");
  await page.clock.runFor(500);
  const before = await page.evaluate(() => window.scrollY);
  await page.getByRole("button", { name: "Sail on for me" }).click();
  await page.clock.runFor(300);
  expect(await page.evaluate(() => window.scrollY) - before, "The trip waits at a chapter that the visitor has already reached, instead of sailing on.").toBeGreaterThan(4);
});

/** The mouse and the keyboard are still on the button that started it, as they are for a real visitor */
for (const [name, act] of [
  ["a scroll", (page: Page) => page.mouse.wheel(0, 200)],
  ["a key", (page: Page) => page.keyboard.press("ArrowDown")],
  ["its own Stop button", (page: Page) => page.getByRole("button", { name: "Stop", exact: true }).click()],
] as const) {
  test(`${name} stops the trip and gives the page back`, async ({ page }) => {
    await page.clock.install();
    await start(page);
    await moving(page);
    await act(page);
    await expect(sailing(page)).not.toBeAttached();
    await expect(page.getByRole("button", { name: /trip|Sail on/ })).toBeVisible();
  });
}

test("asking the device for less motion stops the trip", async ({ page }) => {
  await start(page);
  await moving(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(sailing(page), "The page goes on moving, and the button to stop it is gone. See Guide.tsx.").toHaveCount(0);
});

test("the trip joins where the reader is", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, "#graph");
  await page.getByRole("button", { name: "Sail on for me" }).click();
  await expect(page.getByRole("complementary", { name: "Your guide" })).toContainText(itemAt(CHAPTERS, 4).say);
});

/** The trip is counting down to its start */
// by class: a visitor sees a line fill up, and it has no words
const armed = (page: Page) => page.locator(".gu[data-arming]");

test.describe("the trip offered to a quiet visitor", () => {
  test.use({ offerTrip: true });
  test("starts by itself after a quiet moment at the top", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await playUntil(page, 10, async () => (await sailing(page).count()) === 1, "The trip did not start by itself.");
    await page.clock.runFor(300);
    expect(await page.evaluate(() => window.scrollY), "The visitor has waited already, so the trip has to move at once.").toBeGreaterThan(4);
  });
  test("is never offered again once the visitor scrolls", async ({ page }) => {
    await page.goto("/");
    await expect(armed(page)).toBeAttached();
    await page.mouse.wheel(0, 300);
    await expect(armed(page)).not.toBeAttached();
    expect(await page.evaluate(() => sessionStorage.getItem("trip-offered"))).toBe("1");
  });
  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    test("is not offered", async ({ page }) => {
      await page.clock.install();
      await page.goto("/");
      await expect(page.getByRole("button", { name: "trip" })).toBeVisible();
      await page.clock.runFor(10_000);
      await expect(armed(page)).not.toBeAttached();
      await expect(sailing(page)).not.toBeAttached();
    });
  });
});
