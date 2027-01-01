import { carriesItsWords, onEachScreen } from "./pictures";
import { expect, POSTS, test } from "./site";

/** The blog is the keeper's room, and a post begins on a page of the logbook. The words lie on pictures, so they must be easy to read there. */
onEachScreen("the blog and every post show their picture, and the words on it can be read", async (page, shape) => {
  await page.goto("/blog");
  // by class: the words on the picture have no name of their own
  await carriesItsWords(page, page.getByRole("img", { name: /^The keeper's desk/ }), `logbook-${shape}`, ".kr-words");
  for (const post of POSTS) {
    await page.goto(post);
    // by class: the page of the logbook is only the ground for words, so it has no name
    await carriesItsWords(page, page.locator(".kr-paper img"), `page-${shape}`, ".kr-entry");
  }
});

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
        .poll(
          broken,
          `These words are broken over two lines at ${width} wide. A hyphen does that: choose another word for the title, or keep it in one piece`,
        )
        .toEqual([]);
    }
  }
});
