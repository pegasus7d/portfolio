import type { Page } from "@playwright/test";
import { backToTop, bringUp, expect, jumpTo, playUntil, scrollToY, test } from "./site";

declare global {
  interface Window {
    /** The timers that run now, noted by a test below */ going?: Set<unknown>;
  }
}

/** The shared hooks, seen by a visitor. scripts/mutants.mjs breaks each hook and shows that one of these notices. */

const PROJECT = "/projects/cimba",
  MINUTE = 60_000;
const titleOf = (page: Page) => page.getByRole("heading", { level: 1 });
const barOf = (page: Page) => page.getByRole("navigation", { name: "Page" });
/** From here on the page's clock only moves when the test says so */
async function openWithStillClock(page: Page) {
  await page.clock.install({ time: 0 });
  await page.goto(PROJECT);
  await page.clock.pauseAt(MINUTE);
}
const skill = (page: Page, name: string) =>
  page.getByRole("group", { name: "Claude Code skills" }).getByRole("button", { name });

for (const path of [PROJECT, "/blog/building-intentflow"]) {
  test(`the bar names the page once its title has scrolled away: ${path}`, async ({ page }) => {
    await page.goto(path);
    const bar = barOf(page),
      name = bar.getByText(await titleOf(page).innerText());
    await expect(name).toHaveCSS("opacity", "0");
    // The bar ends 136 from the top of the screen. The title is gone when its last line is above that.
    const gone = Math.ceil(await titleOf(page).evaluate((el) => el.getBoundingClientRect().bottom)) - 136;
    await scrollToY(page, gone - 6);
    await expect(name).toHaveCSS("opacity", "0");
    // In small steps, like a slow reader
    for (let y = gone; y <= gone + 120; y += 20) await scrollToY(page, y);
    await expect(name).toHaveCSS("opacity", "1");
    // The bar hides on the way down, and comes back on the way up with the name in it
    await expect(bar).toHaveCSS("opacity", "0");
    await scrollToY(page, gone + 60);
    await expect(bar).toHaveCSS("opacity", "1");
    await expect(name).toHaveCSS("opacity", "1");
    await backToTop(page);
    await expect(name).toHaveCSS("opacity", "0");
  });
}

test("a page opened half way has its name in the bar at once", async ({ page }) => {
  // The code arrives after the browser has jumped, as on a slow phone. The jump is over, so nobody reports a scroll to it.
  await page.addInitScript(() => {
    const listen = window.addEventListener.bind(window);
    Object.assign(window, {
      addEventListener: (what: string, ...rest: [EventListener, AddEventListenerOptions?]) => {
        if (what !== "scroll" && what !== "resize") listen(what, ...rest);
      },
    });
  });
  let arrive = () => {};
  const jumped = new Promise<void>((done) => {
    arrive = done;
  });
  await page.route("**/*.js", async (route) => {
    await jumped;
    await route.continue();
  });
  await page.goto(`${PROJECT}#skills`, { waitUntil: "commit" });
  await expect(titleOf(page)).not.toBeInViewport();
  arrive();
  await expect(barOf(page).getByText(await titleOf(page).innerText())).toHaveCSS("opacity", "1");
});

test("the bar looks again when the window changes size", async ({ page }) => {
  await page.goto(PROJECT);
  const name = barOf(page).getByText(await titleOf(page).innerText());
  await scrollToY(page, 600);
  await expect(name).toHaveCSS("opacity", "1");
  // The title comes back into view without a scroll, as when a phone is turned and the text above gets shorter
  await titleOf(page).evaluate((el) => {
    el.style.translate = "0 900px";
  });
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(name).toHaveCSS("opacity", "0");
});

test("a story waits for the reader, and rests while it is out of view", async ({ page }) => {
  await openWithStillClock(page);
  const story = page.getByRole("group", { name: "The story in three steps" }),
    now = (name: string) => story.getByRole("button", { name, pressed: true });
  await expect(story).not.toBeInViewport({ ratio: 1 });
  await page.clock.runFor(9000);
  await expect(now("The problem")).toBeVisible();
  await bringUp(story);
  await playUntil(
    page,
    10,
    () => now("The idea").isVisible(),
    "The story did not go on while the reader looked at it.",
  );
  await backToTop(page);
  await expect(story).not.toBeInViewport({ ratio: 1 });
  await page.clock.runFor(9000);
  await expect(now("The idea")).toBeVisible();
});

test("a second press starts the demo again, at its own pace", async ({ page }) => {
  await openWithStillClock(page);
  await skill(page, "Ask the product").click();
  await page.clock.runFor(700);
  await expect(page.getByText("Signing in to the test site")).toBeVisible();
  await skill(page, "Ship a change").click();
  await expect(page.getByText('> git "fix the export button"')).toBeVisible();
  // The timer of the first press would add a line in this time
  await page.clock.runFor(600);
  await expect(page.getByText("New branch: fix-export-button")).toHaveCount(0);
  await page.clock.runFor(100);
  await expect(page.getByText("New branch: fix-export-button")).toBeVisible();
  await expect(page.getByText("Commit: Fix the export button")).toHaveCount(0);
});

test("a timer stops when its part leaves the page", async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.addInitScript(() => {
    const going = new Set<unknown>(),
      { setInterval: start, clearInterval: stop } = window;
    Object.assign(window, {
      setInterval: (...all: Parameters<typeof start>) => {
        const id = start(...all);
        if (all[1] === 620) going.add(id);
        return id;
      },
      clearInterval: (id: number) => {
        going.delete(id);
        stop(id);
      },
      going,
    });
  });
  const going = () => page.evaluate(() => window.going?.size);
  await page.goto(PROJECT);
  // The clock stands still, so the demo cannot end by itself: a forgotten timer stays on the list for ever
  await page.clock.pauseAt(MINUTE);
  await skill(page, "Ask the product").click();
  await expect.poll(going).toBe(1);
  await barOf(page).getByRole("link", { name: "Projects", exact: true }).dispatchEvent("click");
  await expect(barOf(page)).toHaveCount(0);
  await expect.poll(going, "The timer of the demo goes on after its page is gone. See hooks/useTimer.ts.").toBe(0);
});

test("a film fits its card, also after the window changes", async ({ page }) => {
  // From small to large: a film can shrink by itself, but it only grows when it is measured again
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/blog");
  // by class: the film is a drawing without words
  const film = page.locator(".ss-fit").first();
  const spare = () =>
    film.evaluate((el) => Math.round((el.parentElement?.clientWidth ?? 0) - el.getBoundingClientRect().width));
  await expect.poll(spare).toBe(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => film.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(400);
  await expect.poll(spare).toBe(0);
});

test("out of sight everything on the chart holds still, and it goes on when the reader comes back", async ({
  page,
}) => {
  await page.goto("/");
  /** How the animations of the chart that never end are doing now */
  const turning = () =>
    page.locator("#about").evaluate((el) => [
      ...new Set(
        el
          .getAnimations({ subtree: true })
          .filter((a) => a.effect?.getComputedTiming().iterations === Infinity)
          .map((a) => a.playState),
      ),
    ]);
  await jumpTo(page, "#about");
  await expect.poll(turning).toEqual(["running"]);
  await jumpTo(page, "#contact");
  await expect
    .poll(turning, "The chart costs work that nobody sees. Its animations have to read --run, see voyage.css.")
    .toEqual(["paused"]);
  await jumpTo(page, "#about");
  await expect.poll(turning).toEqual(["running"]);
});
