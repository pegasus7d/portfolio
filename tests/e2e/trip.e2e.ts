import type { Page } from "@playwright/test";
import { CHAPTERS } from "@/lib/journey";
import { expect, jumpTo, landsOn, playUntil, test } from "./site";

const sailing = (page: Page) => page.locator("html[data-trip-on]");
const start = async (page: Page) => { await page.goto("/"); await page.getByRole("button", { name: "trip" }).click(); await expect(sailing(page)).toBeAttached(); };
/** The opening waits three seconds before it moves. The page's own clock can run through those. */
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

/** The guide itself never stops the trip, so the mouse and the keyboard have to leave its button first */
const leaveGuide = async (page: Page) => { await page.mouse.move(640, 300); await page.getByRole("button", { name: "Stop", exact: true }).blur(); };

for (const [name, act] of [
  ["a scroll", (page: Page) => page.mouse.wheel(0, 200)],
  ["a key", (page: Page) => page.keyboard.press("ArrowDown")],
  ["its own Stop button", (page: Page) => page.getByRole("button", { name: "Stop", exact: true }).click()],
] as const) {
  test(`${name} stops the trip and gives the page back`, async ({ page }) => {
    await page.clock.install();
    await start(page);
    await moving(page);
    await leaveGuide(page);
    await act(page);
    await expect(sailing(page)).not.toBeAttached();
    await expect(page.getByRole("button", { name: /trip|Sail on/ })).toBeVisible();
  });
}

test("the trip joins where the reader is", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, "#graph");
  await page.getByRole("button", { name: "Sail on for me" }).click();
  await expect(page.getByRole("complementary", { name: "Your guide" })).toContainText(CHAPTERS[4].say);
});

test.describe("the trip offered to a quiet visitor", () => {
  test.use({ offerTrip: true });
  test("starts by itself after a quiet moment at the top", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await playUntil(page, 10, async () => (await sailing(page).count()) === 1, "The trip did not start by itself.");
  });
  test("is never offered again once the visitor scrolls", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".gu[data-arming]")).toBeAttached();
    await page.mouse.wheel(0, 300);
    await expect(page.locator(".gu[data-arming]")).not.toBeAttached();
    expect(await page.evaluate(() => sessionStorage.getItem("trip-offered"))).toBe("1");
  });
  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    test("is not offered", async ({ page }) => {
      await page.clock.install();
      await page.goto("/");
      await expect(page.getByRole("button", { name: "trip" })).toBeVisible();
      await page.clock.runFor(10_000);
      await expect(page.locator(".gu[data-arming]")).not.toBeAttached();
      await expect(sailing(page)).not.toBeAttached();
    });
  });
});
