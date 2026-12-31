import type { Page, Request } from "@playwright/test";
import { expect, PAGES, readDown, test } from "./site";

/** What a page has asked for and not got yet, by name. A film is left out: it goes on arriving while it plays. */
function stillComing(page: Page) {
  const open = new Set<Request>();
  let last = Date.now();
  page.on("request", (file) => { if (file.resourceType() !== "media") { open.add(file); last = Date.now(); } });
  page.on("requestfinished", (file) => open.delete(file));
  page.on("requestfailed", (file) => open.delete(file));
  // One late part can ask for the next one
  return () => [...open].map((file) => file.url()).concat(Date.now() - last < 500 ? ["the page asked for something a moment ago"] : []);
}

for (const path of PAGES) {
  test(`${path} loads whole, with no error and no missing file`, async ({ page }) => {
    const files = stillComing(page);
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await readDown(page);
    const broken = () => page.locator("img").evaluateAll((all) => all.flatMap((i) => (i instanceof HTMLImageElement && i.checkVisibility() && !(i.complete && i.naturalWidth) ? [i.src] : [])));
    await expect.poll(broken, "These pictures never arrived").toEqual([]);
    await expect.poll(files, "These files never arrived").toEqual([]);
  });
}

test("every link to a page or a section of this site leads somewhere", async ({ page, request }) => {
  const links = new Map<string, string>();
  for (const path of PAGES) {
    await page.goto(path);
    for (const href of await page.locator("a[href^='/']").evaluateAll((all) => all.map((a) => a.getAttribute("href") ?? ""))) links.set(href, path);
  }
  expect(links.size).toBeGreaterThan(PAGES.length);
  const lost: string[] = [], pages = new Map<string, string>();
  for (const [href, from] of links) {
    const [path = "", id] = href.split("#");
    if (!pages.has(path)) { const answer = await request.get(path); pages.set(path, answer.ok() ? await answer.text() : ""); }
    const text = pages.get(path);
    if (!text || (id && !text.includes(`id="${id}"`))) lost.push(`${href}, linked from ${from}`);
  }
  expect(lost, "These links lead nowhere").toEqual([]);
});

test.describe("a page that does not exist", () => {
  test("says so, and shows the way back", async ({ page, troubles }) => {
    const answer = await page.goto("/no-such-page");
    expect(answer?.status()).toBe(404);
    await expect(page.locator("main a[href='/']").first()).toBeVisible();
    // The one page where a 404 is right
    expect(troubles.splice(0).every((t) => t.includes("404"))).toBe(true);
  });
});
