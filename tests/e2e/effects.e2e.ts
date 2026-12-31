import type { Page } from "@playwright/test";
import { expect, jumpTo, test } from "./site";

/** The shared hooks, seen by a visitor. scripts/mutants.mjs breaks each hook and shows that one of these notices. */

const NAME = ".pb[data-away] b";
/** Goes to a place, and waits until the browser has told the page. Two steps within one frame are one scroll. */
const scrollTo = (page: Page, top: number) => page.evaluate(async (y) => {
  window.scrollTo({ top: y, behavior: "instant" });
  for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
}, top);

for (const path of ["/projects/cimba", "/blog/building-intentflow"]) {
  test(`the bar names the page once its title has scrolled away: ${path}`, async ({ page }) => {
    await page.goto(path);
    const title = page.locator("main h1"), name = page.locator(NAME);
    await expect(page.locator(".pb b")).toHaveCSS("opacity", "0");
    // Small steps, like a slow reader: the bar has to notice the moment itself
    const box = await title.boundingBox();
    if (!box) throw new Error("The page has no title on the screen.");
    const gone = Math.ceil(box.y + box.height - 136);
    await scrollTo(page, gone - 6);
    await expect(name).toHaveCount(0);
    for (let y = gone; y <= gone + 120; y += 20) await scrollTo(page, y);
    await expect(name).toHaveText(await title.innerText());
    // The bar hides on the way down and comes back on the way up, with the name in it
    await scrollTo(page, gone + 60);
    await expect(page.locator(".pb[data-hidden]")).toHaveCount(0);
    await expect(name).toHaveCSS("opacity", "1");
    await scrollTo(page, 0);
    await expect(name).toHaveCount(0);
  });
}

test("a page opened half way has its name in the bar at once", async ({ page }) => {
  // The code arrives after the browser has jumped, as on a slow phone. The jump is over, so nobody reports a scroll to it.
  await page.addInitScript(() => {
    const listen = window.addEventListener.bind(window) as (...all: unknown[]) => void;
    window.addEventListener = (...all: unknown[]) => { if (all[0] !== "scroll" && all[0] !== "resize") listen(...all); };
  });
  let arrive = () => {};
  const jumped = new Promise<void>((done) => { arrive = done; });
  await page.route("**/*.js", async (route) => { await jumped; await route.continue(); });
  await page.goto("/projects/cimba#skills", { waitUntil: "commit" });
  await expect.poll(() => page.locator("main h1").evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThan(0);
  arrive();
  await expect(page.locator(NAME)).toHaveCount(1);
});

test("the bar looks again when the window changes size", async ({ page }) => {
  await page.goto("/projects/cimba");
  await scrollTo(page, 600);
  await expect(page.locator(NAME)).toHaveCount(1);
  // The title comes back into view without a scroll, as when a phone is turned and the text above gets shorter
  await page.locator("main h1").evaluate((el) => { el.style.translate = "0 900px"; });
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(page.locator(NAME)).toHaveCount(0);
});

test("a story waits for the reader, and rests while it is out of view", async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.goto("/projects/cimba");
  await page.clock.pauseAt(60_000);
  const story = page.locator(".st"), seen = () => story.evaluate((el) => { const b = el.getBoundingClientRect(); return b.top >= 0 && b.bottom <= window.innerHeight; });
  await page.evaluate(() => { window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }); });
  await expect.poll(seen).toBe(false);
  await page.clock.runFor(9000);
  await expect(story).toHaveAttribute("data-at", "0");
  await story.evaluate((el) => { el.scrollIntoView({ behavior: "instant", block: "center" }); });
  await expect.poll(seen).toBe(true);
  await expect.poll(async () => { await page.clock.runFor(700); return story.getAttribute("data-at"); }).toBe("1");
  await page.evaluate(() => { window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }); });
  await expect.poll(seen).toBe(false);
  // The browser reports what is in view with the next picture it draws
  await page.evaluate(() => new Promise<void>((done) => { const seen = new IntersectionObserver(() => { seen.disconnect(); done(); }); seen.observe(document.body); }));
  await page.clock.runFor(9000);
  await expect(story).toHaveAttribute("data-at", "1");
});

test("a second press starts the demo again, at its own pace", async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.goto("/projects/cimba");
  await page.clock.pauseAt(60_000);
  await jumpTo(page, ".cs");
  const lines = page.locator(".cs-screen li"), pick = (i: number) => page.locator(".cs-list button").nth(i).click();
  await pick(0);
  await page.clock.runFor(700);
  await expect(lines).toHaveCount(2);
  await pick(1);
  // The timer before it would add a line in this time
  await page.clock.runFor(600);
  await expect(lines).toHaveCount(1);
  await page.clock.runFor(100);
  await expect(lines).toHaveCount(2);
  await pick(2);
  await page.clock.runFor(9000);
  await expect(lines).toHaveCount(4);
  await expect(page.locator(".cs-screen li[data-kind=end]")).toHaveCount(1);
});

test("a timer stops when its part leaves the page", async ({ page }) => {
  // The clock stands still, so the demo cannot end by itself: a forgotten timer stays on the list for ever
  await page.clock.install({ time: 0 });
  await page.addInitScript(() => {
    const going = new Set<unknown>(), { setInterval: start, clearInterval: stop } = window;
    window.setInterval = ((...all: Parameters<typeof start>) => { const id = start(...all); if (all[1] === 620) going.add(id); return id; }) as typeof start;
    window.clearInterval = ((id: number) => { going.delete(id); stop(id); }) as typeof stop;
    Object.assign(window, { going });
  });
  const going = () => page.evaluate(() => (window as unknown as { going: Set<unknown> }).going.size);
  await page.goto("/projects/cimba");
  await page.clock.pauseAt(60_000);
  await page.locator(".cs-list button").first().click();
  expect(await going()).toBe(1);
  await page.locator(".pb-back").evaluate((el: HTMLElement) => { el.click(); });
  await expect(page.locator(".cs")).toHaveCount(0);
  await expect.poll(going, "The timer of the demo goes on after its page is gone. See hooks/useTimer.ts.").toBe(0);
});

test("a film fits its card, also after the window changes", async ({ page }) => {
  // From small to large: a film can shrink by itself, but it only grows when it is measured again
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/blog");
  const fits = () => page.locator(".card-glow .bg-panel").first().evaluate((card) => {
    const film = card.firstElementChild?.firstElementChild;
    return film ? Math.round(film.getBoundingClientRect().width - card.clientWidth) : "no film yet";
  });
  await expect.poll(fits).toBe(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(fits).toBe(0);
});
