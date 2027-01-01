import type { Page } from "@playwright/test";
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

/** Words that only stand in the code of the shop */
const SHOP = "Which regulars have not ordered this month?";
const broken = (page: Page) => page.getByRole("alert").filter({ hasText: "This demo stopped working" });

test("a demo that cannot load says so, tells us, and leaves the rest of the page alone", async ({ page, troubles }) => {
  const reports = reportsOf(page);
  await loseTheCode(page, SHOP);
  await page.goto("/projects/cimba");
  await expect(broken(page)).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: "AI Workspace" }),
    "The rest of the page goes on",
  ).toBeVisible();
  await expect(broken(page).getByRole("link"), "Only a whole page that broke needs a way back").toHaveCount(0);
  await expect
    .poll(() => reports.length, "Nobody hears that a demo is broken. See report() in lib/report.ts.")
    .toBeGreaterThan(0);
  expect(reports.join()).toContain('"page":"/projects/cimba"');
  // 204 means "nothing new", so the browser asks and then stays on this page
  let asked = 0;
  await page.route("**/projects/cimba", (route) => {
    asked++;
    return route.fulfill({ status: 204 });
  });
  await broken(page).getByRole("button", { name: "Try again" }).click();
  await expect.poll(() => asked, "The button does not load the page again").toBe(1);
  troubles.length = 0;
});

test("trying again brings a broken demo back", async ({ page, troubles }) => {
  const code = await loseTheCode(page, SHOP);
  await page.goto("/projects/cimba");
  await expect(broken(page)).toBeVisible();
  code.back();
  await broken(page).getByRole("button", { name: "Try again" }).click();
  await expect(demoOn(page).getByRole("button", { name: "Connect all three" })).toBeVisible();
  troubles.length = 0;
});

test("a picture that cannot load just stays away", async ({ page, troubles }) => {
  const code = await loseTheCode(page, "Reply to the PR review");
  await page.goto("/");
  await jumpTo(page, "#projects");
  await expect.poll(code.times, "The picture was never asked for, so this test saw nothing").toBeGreaterThan(0);
  await expect(page.locator("#projects").getByRole("heading", { level: 3, name: "AI Workspace" })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "rough water" })).toHaveCount(0);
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
    await expect(page.getByRole("heading", { name: "This page hit rough water" })).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(menu);
    await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    troubles.length = 0;
  });
}

test("without its paper the resume still opens as a PDF", async ({ page, troubles }) => {
  await loseTheCode(page, "rs-title");
  await page.goto("/blog");
  const asked = page.waitForRequest("**/assets/resume-new.pdf");
  await page.getByRole("banner").getByRole("link", { name: "Resume", exact: true }).click();
  expect((await asked).url()).toContain("/assets/resume-new.pdf");
  troubles.length = 0;
});

test("a visitor who opens the resume in a new tab gets the PDF", async ({ page, context }) => {
  await page.goto("/blog");
  const tab = context.waitForEvent("page");
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Resume", exact: true })
    .click({ modifiers: ["ControlOrMeta"] });
  await tab;
  await expect(page.getByRole("dialog", { name: "Resume" })).toHaveCount(0);
});
