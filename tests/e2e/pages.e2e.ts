import { expect, PAGES, test } from "./site";

for (const path of PAGES) {
  test(`${path} loads whole, with no error and no missing file`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    // Read down the page like a visitor, so every part that loads late does load
    await page.evaluate(async () => {
      const frame = () => new Promise(requestAnimationFrame);
      for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight / 2) { window.scrollTo({ top: y, behavior: "instant" }); for (let i = 0; i < 4; i++) await frame(); }
    });
    const broken = () => page.locator("img").evaluateAll((all) => (all as HTMLImageElement[]).filter((i) => i.checkVisibility() && !(i.complete && i.naturalWidth)).map((i) => i.src));
    await expect.poll(broken, "These pictures never arrived").toEqual([]);
    await page.waitForLoadState("networkidle");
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
    const [path, id] = href.split("#");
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
