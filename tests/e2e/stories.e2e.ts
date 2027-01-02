import type { Locator, Page } from "@playwright/test";
import { FACTS } from "@/lib/facts";
import { bringUp, demoOn, expect, test } from "./site";

/** The stories on the project pages, told by keyboard alone. The guided runs are in demos.e2e.ts. */

/** Each way through a story: the button that is pressed, and what can be read when the next one is there */
type Way = [press: string, then: string | RegExp, times?: number][];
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
        ["Ask my shop as well", "2 kept, 10 back"],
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
        ["Who stopped coming?", /^\d weeks ago$/, 6],
        ["To all six", "All six, then. Still nothing has been sent."],
        ["Yes, send 6", "Got it, once", 6],
        ["Look again on Saturday", "4 mugs are warm again. Elena writes that she has moved away."],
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
        ["Then who was it?", "The stock helper asked 312 times and got no answer."],
        ["Alert me next time", "$41", 2],
        ["One week later", "Stock: 20 questions, no answer."],
      ],
    ],
  },
  {
    name: "IntentFlow",
    path: "/projects/intentflow",
    begins: "sort my holiday photos into folders by file name and clear out the doubles",
    ways: [
      [
        ["Make a plan", "3 Put doubles in the bin"],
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
        ["Ask only this one again", "Passed", 3],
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

/** Opens a story with the page's clock standing still, so nothing happens that the test did not ask for */
async function openStory(page: Page, path: string) {
  await page.clock.install({ time: 0 });
  await page.goto(path);
  const story = demoOn(page),
    keys = story.getByRole("group", { name: "What to do next" }).getByRole("button");
  await bringUp(keys.first());
  await page.clock.pauseAt(60_000);
  return { story, keys };
}

/** The smallest phone, a small one, an upright tablet, and the narrowest wide window */
const WIDTHS = [320, 360, 768, 1024];
/** How high a story is at each width, and how many pixels of it stick out of its card */
async function sizes(page: Page, story: Locator) {
  const all: string[] = [];
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 844 });
    // by class: the card of a story, and what stands in it
    const size = await story.locator(".tale").evaluate((card) => {
      const { left, right, height } = card.getBoundingClientRect(),
        parts = [...card.querySelectorAll(".tale-app, .tale-app :not(svg, svg *), .tale-picture :is(li, p)")];
      const out = parts.map((part) => part.getBoundingClientRect()).filter((part) => part.width);
      const wide = Math.max(0, ...out.map((part) => Math.round(Math.max(part.right - right, left - part.left)))),
        keys = [...card.querySelectorAll("button")].map((key) => Math.round(key.getBoundingClientRect().height));
      return `${Math.round(height)} high, ${wide} out, buttons ${[...new Set(keys)].join(" and ")}`;
    });
    all.push(`${width} wide: ${size}`);
  }
  return all;
}

for (const { name, path, begins, ways } of STORIES)
  for (const way of ways) {
    const turn = way.find(([press]) => ways.every((other) => other === way || !other.some(([p]) => p === press)));
    test(`the story of ${name}, by keyboard: ${turn?.[0] ?? "to its end"}`, async ({ page }) => {
      const { story, keys } = await openStory(page, path);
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

for (const { name, path } of STORIES) {
  test(`the story of ${name} keeps its height, and nothing sticks out of its card`, async ({ page }) => {
    const { story, keys } = await openStory(page, path),
      next = keys.first();
    const begin = await sizes(page, story);
    for (const size of begin)
      expect(size, "Something is wider than the card, or a button needs two lines. See tale.css.").toMatch(
        / 0 out, buttons 48$/,
      );
    while ((await next.innerText()) !== "Start again") {
      await next.click();
      for (const ms of [0, 1500, 2500, 9000]) {
        await page.clock.runFor(ms);
        expect(await sizes(page, story), "The page below jumps while the story is told").toEqual(begin);
      }
    }
  });

  test(`with less motion there is time to read every sentence of ${name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { story, keys } = await openStory(page, path),
      next = keys.first();
    while ((await next.innerText()) !== "Start again") {
      const said = await story.evaluateHandle((el) => {
        const all: { at: number; words: string }[] = [];
        // by class: the words of the story itself, and not the caption of the guided run above it
        const now = () => [...el.querySelectorAll(".tale [aria-live]")].map((part) => part.textContent).join(" "),
          before = now();
        const seen = new MutationObserver(() => {
          const words = now();
          // What stood there before the press has been read: the visitor sent it away
          if (words !== (all.at(-1)?.words ?? before)) all.push({ at: Date.now(), words });
        });
        seen.observe(el, { subtree: true, childList: true, characterData: true });
        return { all, seen };
      });
      await next.click();
      await page.clock.runFor(40_000);
      const gone = await said.evaluate(({ all, seen }) => {
        seen.disconnect();
        return all.filter(({ at, words }, i) => {
          const after = all[i + 1];
          return after && !after.words.includes(words) && after.at - at < 3000;
        });
      });
      expect(gone, "These words left before anybody could read them. Use read() and not wait() after them.").toEqual(
        [],
      );
    }
  });
}

test("the holiday photos leave the line below them free, and every file name stands on one line", async ({ page }) => {
  const { story } = await openStory(page, "/projects/intentflow");
  for (const width of [320, 344, 360, 375, 560, 714, 767, 768]) {
    await page.setViewportSize({ width, height: 844 });
    // by class: the photos and their desk are only drawn
    const wrong = await story.locator(".tale-picture").evaluate((picture) => {
      // They slide to their new places. This is about where they come to rest
      for (const move of picture.getAnimations({ subtree: true })) move.finish();
      const box = (el: Element | null) => el?.getBoundingClientRect() ?? new DOMRect(),
        desk = box(picture),
        line = box(picture.querySelector(".tale-foot"));
      return [...picture.querySelectorAll(".ph-photo")].flatMap((photo) => {
        const name = photo.querySelector("span"),
          at = box(photo);
        return [
          at.bottom > desk.bottom && "is cut off",
          at.bottom > line.top && at.right > line.left && "lies on the line below",
          (name?.offsetHeight ?? 0) > 16 && "has its name on two lines",
          (name?.scrollWidth ?? 0) > (name?.clientWidth ?? 0) && "is narrower than its name",
        ].flatMap((what) => (what ? [`${name?.textContent ?? "a photo"} ${what}`] : []));
      });
    });
    expect(wrong, `In a window ${width} wide. See .ph-desk and .ph-photo in photos.css.`).toEqual([]);
  }
});

test("the name of the terminal can be read", async ({ page }) => {
  await page.goto("/projects/intentflow");
  const name = demoOn(page).getByText("intentflow", { exact: true });
  await expect(name).toHaveCSS("font-size", "14px");
  // White with a share of at least 0.7 on a black window is more than 7 to 1
  const share = await name.evaluate((el) => {
    const pen = document.createElement("canvas").getContext("2d");
    if (!pen) return 0;
    pen.fillStyle = getComputedStyle(el).color;
    pen.fillRect(0, 0, 1, 1);
    return (pen.getImageData(0, 0, 1, 1).data[3] ?? 0) / 255;
  });
  expect(share).toBeGreaterThanOrEqual(0.7);
});
