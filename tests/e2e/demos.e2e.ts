import { isTour, TOURS } from "@/components/demos/tours";
import type { TourName } from "@/components/demos/tours";
import { FACTS } from "@/lib/facts";
import { bringUp, demoOn, expect, playUntil, POSTS, PROJECTS, test } from "./site";

const tours = Object.keys(TOURS).filter(isTour);
/** The page a demo lives on. "skills" is the second demo on the AI Workspace page. */
const home = (tour: TourName) =>
  tour === "skills" ? "/projects/cimba" : [...PROJECTS, ...POSTS].find((p) => p.endsWith(`/${tour}`));

for (const tour of tours) {
  test(`"Play it for me" reaches the end: ${tour}`, async ({ page }) => {
    const path = home(tour);
    if (!path)
      throw new Error(
        `The tour "${tour}" belongs to no page. Name it after a file in content/projects or content/blog.`,
      );
    await page.clock.install();
    await page.goto(path);
    const demo = demoOn(page, tour === "skills" ? 1 : 0);
    await bringUp(demo);
    await demo.getByRole("button", { name: "Play it for me" }).click();
    // by class: the sentence beside the button changes all the time, so it has no name
    const caption = demo.locator(".gd-bar p");
    const says = (words: string) =>
      playUntil(
        page,
        25,
        async () => (await caption.textContent()) === words,
        `The hand never got to "${words}". Compare the words on the buttons with components/demos/tours.ts.`,
      );
    for (const { say } of TOURS[tour].moments) await says(say);
    await says(`What this means${TOURS[tour].meaning}`);
    await expect(demo.getByRole("button", { name: "Play again" })).toBeVisible();
  });
}

test("on a phone the end of a guided run can be read, and the next button is there", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await page.goto("/projects/ask-cimba-tests");
  const demo = demoOn(page),
    meaning = demo.getByText("What this means");
  await bringUp(demo);
  await demo.getByRole("button", { name: "Play it for me" }).click();
  await playUntil(page, 60, () => meaning.isVisible(), "The guided run never got to its end.");
  await page.clock.runFor(1000);
  for (const part of [meaning, demo.getByRole("button", { name: "Start again" })])
    await expect
      .poll(
        () =>
          part.evaluate((el) => {
            const { left, top, width, height } = el.getBoundingClientRect(),
              there = document.elementFromPoint(left + width / 2, top + height / 2);
            return there !== null && (el.contains(there) || there.contains(el));
          }),
        "It lies behind the menu or below the screen. See .gd-bar in demos.css and reveal() in player.ts.",
      )
      .toBe(true);
  await demo.getByRole("button", { name: "Start again" }).press("Enter");
  await expect(meaning, "Who goes on by hand needs the picture, and the caption lies over it").toHaveCount(0);
});

test("a press on the demo stops the hand", async ({ page }) => {
  await page.goto("/projects/cimba");
  const demo = demoOn(page);
  await demo.getByRole("button", { name: "Play it for me" }).click();
  await expect(demo.getByRole("button", { name: "Stop", exact: true })).toBeVisible();
  // by class: any empty spot in the demo will do
  await demo.locator(".tale-picture").click({ position: { x: 4, y: 4 } });
  await expect(demo.getByRole("button", { name: "Play it for me" })).toBeVisible();
});

/** The moment when a visitor stops the hand, how the page looks then, and what must not happen any more */
const STOPS = [
  {
    when: "before it has begun",
    path: "/projects/cimba",
    moment: ".gd-bar[data-playing]",
    not: "Six regulars have not ordered this month.",
  },
  {
    when: "while it reaches for a button",
    path: "/projects/cimba",
    moment: ".gd-hand[style*=translate]",
    not: "Six regulars have not ordered this month.",
  },
  {
    when: "while it presses",
    path: "/projects/cimba",
    moment: ".gd-hand[data-press]",
    not: "Six regulars have not ordered this month.",
  },
  {
    when: "while it waits for a button that is not there yet",
    path: "/projects/cimba",
    moment: ".gd-bar p span:text-is('Half way a server stops, and another one takes over. Who will come back?')",
    not: "mugs are warm again.",
  },
];
for (const { when, path, moment, not } of STOPS) {
  test(`the hand lets go at once when it is stopped ${when}`, async ({ page }) => {
    await page.clock.install({ time: 0 });
    await page.goto(path);
    const demo = demoOn(page),
      now = demo.locator(moment); // by class: what the hand does is only drawn
    await bringUp(demo);
    await page.clock.pauseAt(60_000);
    await demo.getByRole("button", { name: "Play it for me" }).click();
    for (let step = 0; step < 400 && !(await now.count()); step++) await page.clock.runFor(50);
    await expect(now.first(), "The hand never got to this moment, so this test saw nothing").toBeAttached();
    await demo.getByRole("button", { name: "Stop", exact: true }).click();
    await page.clock.runFor(8000);
    await expect(demo.getByRole("button", { name: "Play it for me" })).toBeVisible();
    await expect(
      demo.getByText(not),
      "The hand went on after it was stopped. See stopped() in components/demos/player.ts.",
    ).toHaveCount(0);
  });
}

test("a hand that finds no button gives up, and says where to repair it", async ({ page, troubles }) => {
  await page.clock.install();
  await page.goto("/projects/cimba");
  const demo = demoOn(page);
  await demo.getByRole("button", { name: "Play it for me" }).click();
  // Playing puts the demo back to its beginning, so the button gets its wrong name again each time we look
  const rename = () =>
    demo.evaluate((el) => {
      for (const b of el.querySelectorAll("button"))
        if (b.textContent.startsWith("Who stopped")) b.textContent = "Something else";
    });
  await playUntil(
    page,
    40,
    async () => {
      await rename();
      return demo.getByRole("button", { name: "Play it for me" }).isVisible();
    },
    "The hand looks for its button for ever.",
  );
  expect(troubles.join()).toContain('no button starts with "Who stopped"');
  troubles.length = 0;
});

test("the hand goes on when the place of a result cannot be seen", async ({ page }) => {
  await page.clock.install();
  await page.goto("/projects/cimba");
  const demo = demoOn(page, 1);
  // by class: the part where a skill shows its lines
  await page.addStyleTag({ content: ".cs-screen { display: none; }" });
  await demo.getByRole("button", { name: "Play it for me" }).click();
  await playUntil(
    page,
    90,
    () => demo.getByRole("button", { name: "Play again" }).isVisible(),
    "The hand never got to the end.",
  );
  await expect(demo.getByRole("button", { name: "Play again" })).toBeVisible();
});

test("in the race of one search the new way is there first, and the numbers are those of the resume", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: /^Cimba.ai/ }).click();
  const race = page.getByRole("figure", { name: /^Two things that got better/ });
  await bringUp(race);
  const pick = (name: string) => race.getByRole("button", { name }).click();
  const now = race.locator("[data-lane=new]"), // by class: a way with a dot on it, only drawn
    before = race.locator("[data-lane=old]"); // by class: the same
  /** What stands at the end of each way */
  const at = async () => [await now.innerText(), await before.innerText()];
  await page.clock.runFor(10_000);
  await pick("Leo");
  expect(await at(), "Both set off at the same moment").toEqual([
    expect.stringContaining("Still looking"),
    expect.stringContaining("Still looking"),
  ]);
  await page.clock.runFor(FACTS.lookupAfter * 20 + 100);
  expect(await at(), "The new one is there while the old one still looks").toEqual([
    expect.stringMatching(/Leo\s+Found/),
    expect.stringContaining("Still looking"),
  ]);
  await page.clock.runFor(FACTS.lookupBefore * 20);
  expect((await at())[1]).toMatch(/Leo\s+155 ms later/);
  await expect(race).toContainText("55 ms instead of 210 ms for the slowest 1 search in 100.");
  // Somebody else, while the first search is still on its way: it begins again, and the first one must not end it
  await pick("Mina");
  await page.clock.runFor(1000);
  await pick("Asha");
  await page.clock.runFor(500);
  expect((await at())[0], "The search before this one ended it").toContain("Still looking");
  // The other thing: everything moves, and the ten lamps stay as they are
  await race.getByRole("button", { name: "Never off" }).click();
  await race.getByRole("button", { name: "Move them over" }).click();
  await page.clock.runFor(1200);
  const lamps = race.locator(".mv-lamps i"); // by class: lamps, only drawn
  await expect(race).toContainText("Moving, and no lamp goes out.");
  await expect(lamps).toHaveCount(FACTS.customers);
  await page.clock.runFor(4000);
  await expect(race).toContainText("All moved, and no lamp goes out.");
});
