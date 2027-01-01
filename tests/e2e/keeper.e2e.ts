import { lowest } from "./contrast";
import { expect, POSTS, test } from "./site";

/** The blog is the keeper's room, and a post begins on a page of the logbook. The words lie on pictures, so they must be easy to read there. */
const SIZES = [
  ["a computer", 1440, 900, "wide"],
  ["a low window", 1366, 768, "wide"],
  ["an upright tablet", 768, 1024, "tall"],
  ["a phone", 390, 844, "tall"],
] as const;

for (const [device, width, height, shape] of SIZES) {
  test.describe(`on ${device}`, () => {
    test.use({ viewport: { width, height } });
    test("the blog and every post show their picture, and the words on it can be read", async ({ page }) => {
      for (const [path, words, name] of [
        ["/blog", ".kr-words", "logbook"],
        ...POSTS.map((post) => [post, ".kr-entry", "page"] as const),
      ] as const) {
        await page.goto(path);
        // by class: the page of the logbook is only the ground for words, so it has no name
        const picture = page.locator(".sn-frame img, .kr-paper img");
        await expect
          .poll(() => picture.evaluate((e) => (e instanceof HTMLImageElement && e.naturalWidth ? e.currentSrc : "")), {
            message: `The picture of ${path} did not arrive. Make it with: bun run render:sizes`,
          })
          .toContain(`/world/${name}-${shape}-`);
        expect(
          await lowest(page, words),
          `The words at the top of ${path} are hard to read on the picture`,
        ).toBeGreaterThan(6);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
          `${path} is wider than the screen`,
        ).toBeLessThanOrEqual(0);
      }
    });
  });
}

test("nothing moves behind the title of a post", async ({ page }) => {
  await page.goto("/blog/building-intentflow");
  // by class: the page of the logbook is a drawing
  const moving = await page.locator(".kr-entry").evaluate((entry) => entry.getAnimations({ subtree: true }).length);
  expect(moving, "A post is read in peace: no light flickers on its page. See docs/WORLD.md").toBe(0);
});

test("no word in the title of a post is broken in two, on any phone", async ({ page }) => {
  for (const path of POSTS) {
    await page.goto(path);
    for (const width of [344, 360, 375, 390, 412, 430]) {
      await page.setViewportSize({ width, height: 844 });
      const broken = () =>
        page.getByRole("heading", { level: 1 }).evaluate((title) => {
          const walk = document.createTreeWalker(title, NodeFilter.SHOW_TEXT),
            found: string[] = [];
          for (let text = walk.nextNode(); text; text = walk.nextNode())
            for (const { 0: word, index } of (text.textContent ?? "").matchAll(/\S+/g)) {
              const range = document.createRange();
              range.setStart(text, index);
              range.setEnd(text, index + word.length);
              if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) found.push(word);
            }
          return found;
        });
      await expect
        .poll(broken, `These words stand on two lines at ${width} wide, see whole() in Entry.tsx`)
        .toEqual([]);
    }
  }
});
