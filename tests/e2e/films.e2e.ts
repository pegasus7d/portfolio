import { bringUp, expect, playUntil, test } from "./site";

/** The small drawn films on the cards. They have no words for a screen reader, so they are found by class. */

/** What the last picture of each film shows, and how often */
const ENDS = [
  { slug: "command-center", what: "the reply is approved", end: ".pj-approve[data-on]", times: 1 },
  { slug: "intentflow", what: "the plan has run", end: ".pj-ok[data-on]", times: 1 },
  {
    slug: "usage-insights",
    what: "the third number is on show",
    end: ".pj-tabs [data-target=failures][data-on]",
    times: 1,
  },
  { slug: "distributed-encode", what: "one piece is left in the line", end: ".pj-chunk[data-on]", times: 1 },
  { slug: "ai-video-studio", what: "all seven stages are done", end: ".pj-stage[data-on]", times: 7 },
  { slug: "cimba", what: "the shop", end: ".pv", times: 1 },
  { slug: "integrations", what: "the apps and their cables", end: ".pv-board", times: 1 },
  { slug: "ask-cimba-tests", what: "the wall of answers", end: ".pv-tests i", times: 50 },
];
for (const { slug, what, end, times } of ENDS) {
  test(`the film on the card of ${slug} ends with: ${what}`, async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await page.getByText(/^See all \d+ projects$/).click();
    const card = page.locator(`[data-project-slug=${slug}]`); // by class: the film has no words, and its card has the address
    await bringUp(card);
    await playUntil(
      page,
      20,
      async () => (await card.locator(end).count()) === times,
      `The film never shows that ${what}. See components/stageshow/ProjectScene.tsx.`,
    );
    await page.clock.runFor(5000);
    await expect(card.locator(end), "The film rests on its last picture").toHaveCount(times);
  });
}

/** Both films on the blog, with a picture from their middle that goes away again */
const POSTS = [
  { name: "the race between a loop and a plan", middle: ".pf-race li[data-now]" },
  { name: "the five copies that become one", middle: ".pf-files[data-merged]" },
];
for (const { name, middle } of POSTS) {
  test(`the film of a post plays through: ${name}`, async ({ page }) => {
    await page.clock.install();
    await page.goto("/blog");
    const now = page.locator(middle);
    await playUntil(
      page,
      15,
      async () => (await now.count()) > 0,
      "The film never starts. See components/stageshow/PostScene.tsx.",
    );
    await playUntil(page, 25, async () => (await now.count()) === 0, "The film never gets to its end.");
    await expect(now).toHaveCount(0);
  });
}
