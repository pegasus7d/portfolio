import type { Page } from "@playwright/test";
import { itemAt } from "@/lib/list";
import { CHAPTERS } from "@/lib/journey";
import { expect, finger, jumpTo, landsOn, playUntil, scrollToY, test } from "./site";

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

test("the page stays where it is until somebody presses the button", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "trip" })).toBeVisible();
  // Long enough for anything that only waits, and then long enough to see it move
  await page.clock.fastForward("10:00");
  await page.clock.runFor(2000);
  await expect(sailing(page), "The trip took the page away from somebody who pressed nothing").toHaveCount(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

/** The line at the foot of the page, with the boat on it, and where a place on it is: 2.5 is half way from the third light to the fourth */
const course = (page: Page) => page.getByRole("slider", { name: "Your place on this page" });
async function placeOn(page: Page, at: number) {
  const box = await course(page).boundingBox();
  if (!box) throw new Error("The course line has no place on the screen. See CourseLine.tsx.");
  return { x: box.x + (box.width * at) / (CHAPTERS.length - 1), y: box.y };
}
/** Where the boat is on its line, from 0 to 5 */
const boatAt = (page: Page) => course(page).evaluate((line) => Number(line.style.getPropertyValue("--at")));

test("the boat can be dragged, and the page goes with it", async ({ page }) => {
  await page.clock.install();
  await start(page);
  await moving(page);
  const from = await placeOn(page, await boatAt(page)),
    to = await placeOn(page, 2.5);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await expect(sailing(page), "Who takes the boat ends the trip").not.toBeAttached();
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await expect.poll(() => boatAt(page), "The boat is not under the mouse").toBeCloseTo(2.5, 1);
  await expect(course(page)).toHaveAttribute("aria-valuetext", CHAPTERS.at(2)?.question ?? "");
  await page.mouse.up();
  const stays = await page.evaluate(() => window.scrollY);
  // The mouse is free again, and the boat does not follow it any more
  await page.mouse.move(from.x, from.y);
  expect(await page.evaluate(() => window.scrollY)).toBe(stays);
  // Let go right beside a light, it goes in there
  await page.mouse.move(to.x, to.y);
  await page.mouse.down();
  const light = await placeOn(page, 3.05);
  await page.mouse.move(light.x, light.y, { steps: 5 });
  await page.mouse.up();
  await landsOn(page, "skills");
});

test("a press on the line goes to that light, and the arrow keys go from light to light", async ({ page }) => {
  await page.goto("/");
  const light = await placeOn(page, 1);
  await page.mouse.click(light.x, light.y);
  await landsOn(page, "about");
  const water = await placeOn(page, 2.5);
  await page.mouse.click(water.x, water.y);
  await expect.poll(() => boatAt(page), "Between two lights the boat goes to the very place").toBeCloseTo(2.5, 1);
  await course(page).focus();
  for (const [key, id] of [
    // First back to the beginning of the chapter one is in
    ["ArrowLeft", "projects"],
    ["ArrowRight", "skills"],
    ["ArrowLeft", "projects"],
    ["End", "contact"],
  ] as const) {
    await page.keyboard.press(key);
    await landsOn(page, id);
  }
  await page.keyboard.press("Home");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  // Other keys stay with the page
  await page.keyboard.press("PageDown");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
});

test.describe("the boat under a finger", () => {
  test.use({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
  test("a finger drags it sideways, and up and down still scrolls", async ({ page }) => {
    await page.goto("/");
    const hand = await finger(page);
    const from = await placeOn(page, 0.1),
      to = await placeOn(page, 1.5);
    await hand.drag(from.x, from.y, to.x - from.x, 0);
    await expect.poll(() => boatAt(page)).toBeCloseTo(1.5, 1);
    const before = await page.evaluate(() => window.scrollY);
    await hand.drag(to.x, to.y, 0, -300);
    await expect
      .poll(
        async () => (await page.evaluate(() => window.scrollY)) - before,
        "The finger on the line no longer scrolls",
      )
      .toBeGreaterThan(100);
  });
});

test("the boat rests exactly on a light while the page rests at the beginning of a chapter", async ({ page }) => {
  await page.goto("/");
  expect(await boatAt(page)).toBe(0);
  for (const [i, { id }] of [...CHAPTERS.entries()].slice(1)) {
    await page.getByRole("button", { name: /^Next/ }).click();
    await landsOn(page, id);
    expect(await boatAt(page), `The page rests at "${id}", and the boat is somewhere else`).toBe(i);
  }
});

test("the line leaves alone what is not meant for it: a mouse that only lets go there, and keys of the browser", async ({
  page,
}) => {
  await page.goto("/");
  const far = await placeOn(page, 4);
  // Pressed on the sea above, and let go over the line: as when somebody marks some words
  await page.mouse.move(far.x, far.y - 200);
  await page.mouse.down();
  await page.mouse.move(far.x, far.y, { steps: 4 });
  await page.mouse.up();
  await course(page).focus();
  // With Shift an arrow marks words, and with Alt it goes back
  await page.keyboard.press("Shift+ArrowRight");
  // The same key alone goes one chapter further, and only one: nothing before it has moved the page
  await page.keyboard.press("ArrowRight");
  await landsOn(page, "about");
  expect(await boatAt(page)).toBe(1);
});

test("each of three quick presses of an arrow key counts", async ({ page }) => {
  await page.goto("/");
  await course(page).focus();
  // While the page is still gliding to the first one
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight", { delay: 60 });
  await landsOn(page, "skills");
  for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft", { delay: 60 });
  await landsOn(page, "about");
});

test("the bar never invites to the chapter that somebody is already reading", async ({ page }) => {
  await page.goto("/");
  const top = (id: string) =>
    page.evaluate((name) => (document.getElementById(name)?.getBoundingClientRect().top ?? 0) + window.scrollY, id);
  for (const [i, { id, question }] of [...CHAPTERS.entries()].slice(1)) {
    // Its title stands in the upper third, and the page has not come to rest yet
    await scrollToY(page, (await top(id)) - 240);
    await expect(course(page), `The title of "${id}" can be read`).toHaveAttribute("aria-valuetext", question);
    await expect(page.getByRole("button", { name: /^(Next|The end)/ })).toContainText(
      CHAPTERS.at(i + 1)?.question ?? "Back to the start",
    );
  }
});

for (const [width, height] of [
  [390, 844],
  [320, 640],
  [768, 1024],
  [1440, 900],
] as const)
  test(`the whole height of the highlights button opens its list at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const button = page.getByRole("button", { name: "Work highlights" }),
      box = await button.boundingBox();
    if (!box) throw new Error("The button has no place on the screen");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 2);
    await expect(
      page.getByRole("region", { name: "Work highlights" }),
      "Something invisible lies over its lower edge. See .gu-line::before in guide.css.",
    ).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

for (const [width, height] of [
  [1440, 900],
  [390, 844],
  [844, 390],
] as const)
  test(`somebody with a keyboard sees the boat they steer at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await course(page).focus();
    await page.keyboard.press("ArrowRight");
    await landsOn(page, "about");
    // by class: the boat is a drawing, and it carries the mark of the keyboard
    const boat = page.locator(".gu-boat svg");
    await expect(boat).toBeInViewport({ ratio: 0.9 });
    await expect(boat).toHaveCSS("outline-style", "solid");
  });
