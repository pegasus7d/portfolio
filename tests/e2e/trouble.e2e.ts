import type { Locator, Page } from "@playwright/test";
import { demoOn, expect, jumpTo, loseTheCode, test } from "./site";

/** What a visitor gets when something breaks. The errors in the console are part of these tests, so each one takes them out again. */

/** The reports that the page sends to our own server */
function reportsOf(page: Page) {
  const sent: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/problem")) sent.push(r.postData() ?? "");
  });
  return sent;
}

/** Words that only stand in the code of the café */
const SHOP = "Your mug misses you.";
/** What a reader gets in the place of a part whose code did not arrive */
const missing = (part: Locator) => ({
  words: part.getByRole("status").filter({ hasText: "This part did not load." }),
  button: part.getByRole("button", { name: "Try again" }),
});
/** Marks the page that is open now. Gone means that the whole page was loaded again. */
const mark = (page: Page) => page.evaluate(() => void Reflect.set(window, "samePage", true));
const isMarked = (page: Page) => page.evaluate(() => Reflect.get(window, "samePage") === true);

/** Counts how often the browser asks for a whole new page. It is told "nothing new", so it stays, and we can see what ran on this one. */
async function newPages(page: Page) {
  let asked = 0;
  await page.route(
    () => true,
    (route) => {
      if (!route.request().isNavigationRequest()) return route.fallback();
      asked++;
      return route.fulfill({ status: 204 });
    },
  );
  return () => asked;
}

/** The parts that load later, and something a visitor can use in each once it is there */
const LATE = [
  { part: "a demo", path: "/projects/cimba", words: SHOP, place: "Try AI Workspace", back: "Who stopped coming?" },
  {
    part: "the film story",
    path: "/projects/ai-video-studio",
    words: "fs-topic",
    place: "main",
    back: "Skip to the film",
  },
];
for (const { part, path, words, place, back } of LATE) {
  test(`${part} that cannot load says so in its place, tells us once, and comes back when asked`, async ({
    page,
    troubles,
  }) => {
    const reports = reportsOf(page);
    await page.goto(path);
    const whole = page.getByRole("main").getByText(back, { exact: true });
    await expect(whole).toBeVisible();
    const high = () => page.evaluate(() => document.documentElement.scrollHeight);
    const before = await high();

    const code = await loseTheCode(page, words);
    await page.reload();
    await mark(page);
    const box = place === "main" ? page.getByRole("main") : page.getByRole("region", { name: place });
    await expect(missing(box).words).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 }), "The rest of the page goes on").toBeVisible();
    expect(await high(), "The page below jumped when the part went missing. See room in Safe.tsx.").toBe(before);
    await expect.poll(() => reports.length, "Nobody hears of it. See report() in lib/report.ts.").toBe(1);
    expect(reports.join()).toContain(`"page":"${path}"`);

    const asked = code.times();
    await missing(box).button.click();
    await expect.poll(code.times, "The button does not ask for the file again").toBeGreaterThan(asked);
    await expect(missing(box).words, "Lost once more, and the reader is not told").toBeVisible();
    code.back();
    await missing(box).button.focus();
    await page.keyboard.press("Enter");
    await expect(whole).toBeVisible();
    await expect(missing(box).button).toHaveCount(0);
    expect(await isMarked(page), "The whole page was loaded again for one part").toBe(true);
    expect(await page.evaluate(() => document.activeElement !== document.body), "The keyboard lost its place").toBe(
      true,
    );
    expect(await high()).toBe(before);
    troubles.length = 0;
  });
}

test("the demos on the home page say so too, and one that is missing leaves the others alone", async ({
  page,
  troubles,
}) => {
  const all = await loseTheCode(page, "Explain the bill"),
    shop = await loseTheCode(page, SHOP);
  await page.goto("/");
  await jumpTo(page, "#projects");
  const fold = page.getByRole("group").filter({ hasText: "Play with all nine demos here" }).last();
  await page.getByText("Play with all nine demos here").click();
  await expect(missing(fold).words).toBeVisible();
  all.back();
  await missing(fold).button.click();
  const tabs = page.getByRole("group", { name: "Choose a demo" });
  await expect(tabs).toBeVisible();
  await expect(missing(fold).words, "The café is missing, and nobody says so").toBeVisible();
  await tabs.getByRole("button", { name: "Weigh an answer" }).click();
  await expect(missing(fold).button).toHaveCount(0);
  await tabs.getByRole("button", { name: "Find the cold mugs" }).click();
  shop.back();
  await missing(fold).button.click();
  await expect(demoOn(page).getByRole("button", { name: "Who stopped coming?" })).toBeVisible();
  troubles.length = 0;
});

/** Files that come with the home page. Without one of them every button on it is dead. */
for (const { what, words, late } of [
  { what: "the chapters", words: "My three best projects. They turn", late: false },
  { what: "the chapters, lost while React waits for it,", words: "My three best projects. They turn", late: true },
  { what: "React itself", words: "Minified React error", late: false },
]) {
  test(`without the code of ${what} the home page keeps its words, says so, and wakes up when asked`, async ({
    page,
    troubles,
  }) => {
    const reports = reportsOf(page),
      code = await loseTheCode(page, words, late);
    await page.goto("/#skills", { waitUntil: late ? "commit" : "load" });
    // The loader takes the place of a plain list as soon as it runs. Two free moments later React has asked for its files.
    if (late) await page.waitForFunction(() => !Array.isArray(Reflect.get(window, "TURBOPACK") ?? []));
    if (late) for (let i = 0; i < 2; i++) await page.evaluate(() => new Promise((done) => requestIdleCallback(done)));
    code.drop();
    await mark(page);
    const skills = page.locator("#skills"),
      roles = page.getByRole("group", { name: "What are you hiring for?" });
    await expect(missing(skills).words).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" }), "One in each chapter with buttons").toHaveCount(5);
    await expect(page.getByRole("status").filter({ hasText: "This part did not load." }), "Read out once").toHaveCount(
      1,
    );
    await expect(roles, "The words of the server are gone").toBeVisible();
    const high = () => skills.evaluate((e) => Math.round(e.getBoundingClientRect().height)),
      before = await high();
    expect(reports, "One line in our log, not one for each file or chapter").toHaveLength(1);
    expect(reports[0]).toContain("Files of the page did not load: static/chunks/");

    const asked = code.times();
    await missing(skills).button.click();
    await expect.poll(code.times).toBeGreaterThan(asked);
    await expect(missing(skills).words).toBeVisible();
    code.back();
    await missing(skills).button.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);
    await expect(skills, "The keyboard lost its place").toBeFocused();
    const last = roles.getByRole("button").last();
    await expect
      .poll(async () => {
        await last.click();
        return last.getAttribute("aria-pressed");
      }, "The buttons are still dead")
      .toBe("true");
    expect(await isMarked(page), "The whole page was loaded again").toBe(true);
    expect(reports).toHaveLength(1);
    expect(
      troubles.filter((t) => !/ERR_FAILED/.test(t)),
      "React drew the page anew instead of going on. See wake() in lib/lost-files.ts.",
    ).toEqual([]);
    expect(await high(), "The chapter changed its height").toBe(before);
    troubles.length = 0;
  });
}

test("a file that is lost only once comes back without a word", async ({ page, troubles }) => {
  const code = await loseTheCode(page, "My three best projects. They turn");
  await page.goto("/");
  await expect.poll(code.times).toBe(1);
  code.back();
  const list = page.getByRole("region", { name: "Work highlights" });
  await expect(async () => {
    // On a busy computer the list opens later than the half second below. The button is called "Close" by then
    if (!(await list.isVisible())) await page.getByRole("button", { name: "Work highlights" }).click({ timeout: 500 });
    await expect(list).toBeVisible({ timeout: 500 });
  }, "The button is still dead").toPass();
  await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);
  troubles.length = 0;
});

test("a demo that a newer version of the site took away brings a new page", async ({ page, troubles }) => {
  await loseTheCode(page, SHOP, false, 404);
  await page.goto("/projects/cimba");
  const shop = page.getByRole("region", { name: "Try AI Workspace" });
  await expect(missing(shop).words).toBeVisible();
  const asked = await newPages(page);
  await missing(shop).button.click();
  await expect.poll(asked, "The file is gone for good, so only a new page helps").toBe(1);
  troubles.length = 0;
});

test("a picture that cannot load just stays away", async ({ page, troubles }) => {
  const code = await loseTheCode(page, "Reply to the PR review");
  await page.goto("/");
  await jumpTo(page, "#projects");
  await expect.poll(code.times, "The picture was never asked for, so this test saw nothing").toBeGreaterThan(0);
  await expect(page.locator("#projects").getByRole("heading", { level: 3, name: "AI Workspace" })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "This page did not load" })).toHaveCount(0);
  // The picture may be asked for once more at any time, and the console tells of it a moment later. So no more is lost, and all of it is told
  code.back();
  await expect.poll(() => troubles.filter((t) => t.includes("ERR_FAILED")).length).toBeGreaterThanOrEqual(code.times());
  troubles.length = 0;
});

/** What stops working while the visitor reads the blog, where they go then, and how much of the site is left */
const BREAKS = [
  { what: "a page", lacks: "IntersectionObserver", link: /Read and try it/, menu: 1 },
  { what: "the menu itself", lacks: "matchMedia", link: /^About$/, menu: 0 },
];
for (const { what, lacks, link, menu } of BREAKS) {
  test(`when ${what} breaks, the visitor reads why and finds the way home`, async ({ page, troubles }) => {
    await page.goto("/blog");
    await expect(page.getByRole("button", { name: /^Pause the film/ }).first()).toBeVisible();
    await page.evaluate((name) => {
      Reflect.set(window, name, undefined);
    }, lacks);
    await page.getByRole("link", { name: link }).first().click();
    await expect(page.getByRole("heading", { name: "This page did not load" })).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(menu);
    await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    const asked = await newPages(page);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect.poll(asked, "The button does not load the page again").toBe(1);
    troubles.length = 0;
  });
}

test("without its paper the resume still opens as a PDF, and we hear of it", async ({ page, troubles }) => {
  const reports = reportsOf(page);
  await loseTheCode(page, "rs-title");
  await page.goto("/blog");
  // The browser stays here. One that is busy with a PDF is never ready for the look that Playwright takes after a test: that took 5 seconds
  await newPages(page);
  const asked = page.waitForRequest("**/assets/resume-new.pdf");
  await page.getByRole("banner").getByRole("link", { name: "Resume", exact: true }).click();
  expect((await asked).url()).toContain("/assets/resume-new.pdf");
  expect(reports.join()).toContain("Failed to load chunk");
  troubles.length = 0;
});

test("a visitor who opens the resume in a new tab gets the PDF", async ({ page, context }) => {
  await page.goto("/blog");
  const tab = context.waitForEvent("page");
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Resume", exact: true })
    .click({ modifiers: ["ControlOrMeta"] });
  await (await tab).close(); // Nobody has to wait for its PDF, see above
  await expect(page.getByRole("dialog", { name: "Resume" })).toHaveCount(0);
});
