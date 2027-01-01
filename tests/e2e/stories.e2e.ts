import { FACTS } from "@/lib/facts";
import { bringUp, demoOn, expect, test } from "./site";

/** The stories on the project pages, told by keyboard alone. The guided runs are in demos.e2e.ts. */

/** Each way through a story: the button that is pressed, and what can be read when the next one is there */
type Way = [press: string, then: string, times?: number][];
const STORIES: { name: string; path: string; begins: string; ways: Way[] }[] = [
  {
    name: "Integrations",
    path: "/projects/integrations",
    begins: "What is your own guess?",
    ways: [
      [
        ["The beach photo", "Google Ads agrees."],
        ["Ask my shop as well", "But ten beach hats were sent back."],
        ["Make all hats free today", "I may look at your shop. I may not change it."],
      ],
      [
        ["The plain photo", "Google Ads does not agree."],
        ["Ask my shop as well", "2 kept, 10 sent back"],
        ["Make all hats free today", "Change the shop"],
      ],
    ],
  },
  {
    name: "AI Workspace",
    path: "/projects/cimba",
    begins: "Fewer coffees every week.",
    ways: [
      [
        ["Who stopped coming?", "Six regulars have not ordered this month."],
        ["Not Elena, she moved", "Left out"],
        ["Yes, send 5", "Got it, once", 5],
        ["Look again on Saturday", "Back again", 4],
      ],
      [
        ["Who stopped coming?", "Last here", 6],
        ["To all six", "All six, then. Still nothing has been sent."],
        ["Yes, send 6", "Got it, once", 6],
        ["Look again on Saturday", "5 mugs are warm again."],
      ],
    ],
  },
  {
    name: "Usage Insights",
    path: "/projects/usage-insights",
    begins: "Seven days, seven bills.",
    ways: [
      [
        ["Look at Thursday", "So it was not the new ones."],
        ["Then who was it?", "asked 312 times"],
        ["Alert me next time", "The alert is on."],
        ["One week later", "Stock asked 20 times and got no answer."],
      ],
    ],
  },
  {
    name: "IntentFlow",
    path: "/projects/intentflow",
    begins: "sort my holiday photos into folders and clear out the doubles",
    ways: [
      [
        ["Make a plan", "3 Put 1 double in the bin"],
        ["No, keep both", "Stopped. Nothing was touched."],
        ["Yes, do it", "Done. No photo was lost."],
      ],
    ],
  },
  {
    name: "Ask Cimba Tests",
    path: "/projects/ask-cimba-tests",
    begins: "Which one do you trust the least?",
    ways: [
      [
        ["The first", "Other words, same meaning."],
        ["The third", "Right, and easy to see."],
        ["The second", "Two digits changed places"],
        ["Ask only this one again", "Right this time."],
      ],
      [
        ["The second", "Far too much"],
        ["Ask only this one again", "Means the same"],
      ],
    ],
  },
  {
    name: "Distributed Encode",
    path: "/projects/distributed-encode",
    begins: "Your video is the gold one.",
    ways: [
      [
        ["Send my goal", "The four pieces are one video again"],
        ["And when all have gone home?", "asleep", 4],
      ],
    ],
  },
  {
    name: "Command Center",
    path: "/projects/command-center",
    begins: "You have AI helpers, and one page to see them all.",
    ways: [
      [
        ["Put two helpers on it", "That was quick. Shall we believe it?"],
        ["Check it first", "Nothing has left this page yet."],
        ["Send both", "People can pay again, for $0.34 of AI."],
      ],
    ],
  },
  {
    name: "AI Video Studio",
    path: "/projects/ai-video-studio",
    begins: "He has a page of notes, and no camera.",
    ways: [
      [
        ["Make my film", "Four of seven steps were done. Is it all lost?"],
        ["Turn it back on", "Saved", 7],
      ],
    ],
  },
];

for (const { name, path, begins, ways } of STORIES)
  for (const way of ways) {
    const turn = way.find(([press]) => ways.every((other) => other === way || !other.some(([p]) => p === press)));
    test(`the story of ${name}, by keyboard: ${turn?.[0] ?? "to its end"}`, async ({ page }) => {
      await page.clock.install({ time: 0 });
      await page.goto(path);
      const story = demoOn(page),
        keys = story.getByRole("group", { name: "What to do next" }).getByRole("button");
      await bringUp(keys.first());
      await page.clock.pauseAt(60_000);
      const start = await keys.allInnerTexts();
      for (const [press, then, times = 1] of way) {
        await keys.filter({ hasText: press }).press("Enter");
        await expect(
          keys.first(),
          "The keyboard has to stay in the story when its button goes busy or away",
        ).toBeFocused();
        await expect(keys.first()).toBeDisabled();
        const before = await story.innerHTML();
        await page.keyboard.press("Enter");
        expect(await story.innerHTML(), "A press on a busy button should change nothing").toBe(before);
        await page.clock.runFor(12_000);
        await expect(story.getByText(then)).toHaveCount(times);
        await expect(story.getByText(then).first()).toBeVisible();
        await expect(keys.first()).toBeEnabled();
      }
      await expect(keys).toHaveText(["Start again"]);
      await page.keyboard.press("Enter");
      await expect(story.getByText(begins)).toBeVisible();
      await expect(keys).toHaveText(start);
      await expect(keys.first()).toBeFocused();
    });
  }

test("the number of apps is the number of logos, and every one is there", async ({ page }) => {
  await page.goto("/projects/integrations");
  const wall = page.getByRole("figure", { name: `${FACTS.integrations} apps, and one question` }),
    logos = wall.getByRole("img");
  await expect(logos).toHaveCount(FACTS.integrations);
  await bringUp(wall);
  const names = await logos.evaluateAll((all) => all.map((logo) => logo.getAttribute("alt")));
  expect(new Set(names).size, "Each app once, and each with its name").toBe(FACTS.integrations);
  const empty = () =>
    logos.evaluateAll((all) => all.filter((logo) => logo instanceof HTMLImageElement && !logo.naturalWidth).length);
  await expect.poll(empty, "A logo is missing in public/icons/apps/").toBe(0);
});
