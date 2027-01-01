import type { Page } from "@playwright/test";
import { itemAt } from "@/lib/list";
import { CHAPTERS } from "@/lib/journey";
import { expect, jumpTo, landsOn, playUntil, test } from "./site";

const sailing = (page: Page) => page.locator("html[data-trip-on]"); // by class: the whole page is under way, not one part
const start = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "trip" }).click();
  await expect(sailing(page)).toBeAttached();
};
/** The page's own clock runs through the first moments, so a busy computer cannot make this late */
const moving = (page: Page) =>
  playUntil(page, 10, () => page.evaluate(() => window.scrollY > 40), "The trip started, but the page does not move.");

test("the one-minute trip tells every chapter and ends at Contact", async ({ page }) => {
  await page.clock.install();
  await start(page);
  const guide = page.getByRole("complementary", { name: "Your guide through this page" }),
    words = guide.locator("p");
  for (const { id, say } of CHAPTERS)
    await playUntil(
      page,
      25,
      async () => (await words.count()) > 0 && (await words.textContent()) === say,
      `The trip never told the chapter "${id}".`,
    );
  await playUntil(
    page,
    10,
    async () => (await sailing(page).count()) === 0,
    "The trip should end by itself at Contact.",
  );
  await page.clock.resume();
  await landsOn(page, "contact");
  await expect(guide).toContainText("Back to the start");
});

test("the page moves at once when the trip starts, in the opening and further down", async ({ page }) => {
  await page.clock.install();
  await start(page);
  await page.clock.runFor(300);
  expect(
    await page.evaluate(() => window.scrollY),
    "The trip stands still after a press. A visitor thinks the button is broken. See pace() in components/journey/trip.ts.",
  ).toBeGreaterThan(4);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await jumpTo(page, "#projects");
  await page.clock.runFor(500);
  const before = await page.evaluate(() => window.scrollY);
  await page.getByRole("button", { name: "Sail on for me" }).click();
  await page.clock.runFor(300);
  expect(
    (await page.evaluate(() => window.scrollY)) - before,
    "The trip waits at a chapter that the visitor has already reached, instead of sailing on.",
  ).toBeGreaterThan(4);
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
  await expect(sailing(page), "The page goes on moving, and the button to stop it is gone. See Guide.tsx.").toHaveCount(
    0,
  );
});

test("the trip joins where the reader is", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, "#graph");
  await page.getByRole("button", { name: "Sail on for me" }).click();
  await expect(page.getByRole("complementary", { name: "Your guide" })).toContainText(itemAt(CHAPTERS, 4).say);
});

test("on the trip the boat calls at every port once, and waits at the last one", async ({ page }) => {
  // The clock stands still between our steps, or a slow computer would give the boat less time
  await page.clock.install({ time: 0 });
  await page.goto("/");
  await page.clock.pauseAt(60_000);
  await page.getByRole("button", { name: "trip" }).click();
  await expect(sailing(page)).toBeAttached();
  const guide = page.getByRole("complementary", { name: "Your guide" }),
    slider = page.getByRole("slider", { name: "Sail through my career" });
  /** The browser says what is in view in real time, and our clock would run ahead of it. So each step waits until it has looked. */
  const looked = () =>
    page.evaluate(
      () =>
        new Promise<void>((done) => {
          const look = new IntersectionObserver(() => {
            look.disconnect();
            done();
          });
          look.observe(document.body);
        }),
    );
  const says = async (chapter: number) => {
    await looked();
    return (await guide.innerText()).includes(itemAt(CHAPTERS, chapter).say);
  };
  await playUntil(page, 60, () => says(1), "The trip never got to the map.");
  const ports: number[] = [];
  await playUntil(
    page,
    20,
    async () => {
      const port = Math.round(Number(await slider.inputValue()));
      if (port !== ports.at(-1)) ports.push(port);
      return says(2);
    },
    "The trip stays at the map for ever.",
  );
  // It may still lie at the last port from before, until the map is really on the screen
  expect(
    ports.join(),
    "The boat sets off again before the trip goes on. See onTrip() in components/play/Voyage.tsx.",
  ).toMatch(/^(3,)?0,1,2,3$/);
});

test("the trip ends when a chapter is missing, instead of standing still", async ({ page, troubles }) => {
  await page.goto("/");
  await jumpTo(page, "#projects");
  await page.getByRole("button", { name: "Sail on for me" }).click();
  await expect(sailing(page)).toBeAttached();
  await page.evaluate(() => {
    for (const id of ["projects", "skills", "graph", "contact"]) document.getElementById(id)?.removeAttribute("id");
  });
  await expect(sailing(page)).not.toBeAttached();
  // Asked again, it says what is wrong
  await page.getByRole("button", { name: /trip|Sail on/ }).click();
  await expect
    .poll(
      () => troubles.join(),
      "Nobody hears that the trip has lost a chapter. See startTrip() in components/journey/trip.ts.",
    )
    .toContain("no section has the id");
  troubles.length = 0;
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
    expect(
      await page.evaluate(() => window.scrollY),
      "The visitor has waited already, so the trip has to move at once.",
    ).toBeGreaterThan(4);
  });
  test("waits again whenever the mouse moves", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await page.mouse.move(100, 300);
    for (const x of [200, 300, 400]) {
      await page.clock.runFor(3000);
      await expect(sailing(page), "The trip takes the page away from somebody who is using it").not.toBeAttached();
      await page.mouse.move(x, 300);
      // A hand that rests on the mouse trembles, and that is no movement
      await page.mouse.move(x + 3, 300);
    }
    await playUntil(
      page,
      10,
      async () => (await sailing(page).count()) === 1,
      "The trip did not start after the mouse came to rest.",
    );
    await expect(sailing(page)).toBeAttached();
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
