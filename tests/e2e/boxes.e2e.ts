import { expect, jumpTo, test } from "./site";
import { BOXES, glassOf } from "./world";

/** Presses through a box's choices, quickly and slowly, and looks at every frame: how many contents can be seen, and does anything jump? */
// "still" is the box itself, "room" the page below it. Without the 3D the ranking is a list above the ranked card and grows with the
// matches, and one system has longer names than another. Both only happen when a visitor picks something.
const CASES = [
  {
    name: "career card",
    box: BOXES.career,
    contents: ".vy-jobs > article",
    buttons: ".vy-port",
    still: true,
    room: true,
  },
  {
    name: "project card",
    box: BOXES.project,
    contents: ".sw-words",
    buttons: ".sw-tabs button:not(.sw-pause)",
    still: true,
    room: true,
  },
  {
    name: "ranked card",
    box: BOXES.ranked,
    contents: ".hb-answer",
    buttons: ".hb-roles button",
    still: false,
    room: false,
  },
  { name: "systems", box: BOXES.system, contents: ".fl-sky ol", buttons: ".fl-tabs button", still: true, room: false },
];
for (const { name, box, contents, buttons, still, room } of CASES) {
  test(`one content at a time in the box: ${name}`, async ({ page }) => {
    await page.goto("/");
    await jumpTo(page, box);
    const seen = await page.evaluate(
      async ({ box, contents, buttons }) => {
        const press = [...document.querySelectorAll<HTMLElement>(buttons)],
          pane = document.querySelector<HTMLElement>(box);
        if (!pane || press.length < 2) throw new Error(`${box} or its buttons are not on the page`);
        const visible = (el: Element) => Number(getComputedStyle(el).opacity);
        const shown = () =>
          [...document.querySelectorAll<HTMLElement>(contents)].filter(
            (el) => visible(el) > 0.02 && getComputedStyle(el).visibility !== "hidden",
          );
        // The section arrives, and parts above it load late. What is measured is the box after that.
        const top = () =>
          Math.round(pane.getBoundingClientRect().top + window.scrollY) + document.documentElement.scrollHeight / 1e6;
        for (let same = 0, last = top(); same < 40; last = top()) {
          await new Promise(requestAnimationFrame);
          same = top() === last ? same + 1 : 0;
        }
        const waits = [900, 90, 150, 900],
          places = new Set<number>(),
          pages = new Set<number>(),
          jumps: string[] = [];
        let most = 0,
          before = "",
          turns = 0,
          next = 0,
          n = 0;
        for (const end = performance.now() + 4000; performance.now() < end;) {
          if (performance.now() > next) {
            press[(n + 1) % press.length]?.click();
            next = performance.now() + (waits[n++ % waits.length] ?? 0);
          }
          await new Promise(requestAnimationFrame);
          const now = shown(),
            words = now.map((el) => el.innerText.split("\n")[0]).join();
          most = Math.max(most, now.length);
          // The first line names a content; a demo inside it may change by itself. New words may only take the place of old ones that can no longer be seen
          if (words && before && words !== before && now.some((el) => visible(el) > 0.4))
            jumps.push(words.slice(0, 40));
          if (words !== before) turns++;
          before = words;
          places.add(Math.round(pane.getBoundingClientRect().top + window.scrollY));
          pages.add(document.documentElement.scrollHeight);
        }
        return { most, jumps, turns, places: places.size, pages: pages.size, choices: press.length };
      },
      { box, contents, buttons },
    );
    expect(seen.turns, "The buttons changed nothing, so this test saw nothing").toBeGreaterThan(3);
    expect(
      seen.most,
      "Two contents were visible at once, with their words on top of each other. See .box-each in components/world/boxes.css.",
    ).toBe(1);
    expect(
      seen.jumps,
      "New words replaced old ones that could still be read. The old ones leave first, see hooks/useTurn.ts.",
    ).toEqual([]);
    // Where something may move, it has one place at the start and one for each choice, and does not drift
    expect(seen.places, "The box itself moved while its content changed").toBeLessThanOrEqual(
      still ? 1 : seen.choices + 1,
    );
    expect(
      seen.pages,
      "The page below moved. The box keeps the room of its tallest content, see components/world/Lit.tsx.",
    ).toBeLessThanOrEqual(room ? 1 : seen.choices + 1);
  });
}

test("the career card is only as tall as its words", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, BOXES.career);
  for (const port of ["IIT Kharagpur", "OneLot", "Ittiam", "Cimba.ai"]) {
    await page.getByRole("button", { name: port }).click();
    // The boat sails there first; until then the old card is still the one on show
    await expect(
      page.getByRole("group", { name: "What I did at each port" }).getByRole("heading", { name: port }),
    ).toBeVisible();
    await expect
      .poll(
        () =>
          page
            .locator(BOXES.career)
            .evaluate((el) =>
              Math.abs(
                (el.querySelector(".lit")?.getBoundingClientRect().height ?? 0) -
                  (el.querySelector("article[data-on]")?.getBoundingClientRect().height ?? 0),
              ),
            ),
        `The box around the port ${port} is not the height of its words. See fit in components/world/Lit.tsx.`,
      )
      .toBeLessThan(2);
  }
});

test("weak devices get solid boxes, and more contrast makes them one flat colour", async ({ page }) => {
  await page.goto("/");
  const back = () =>
    glassOf(page, BOXES.project).evaluate(
      (el) => getComputedStyle(el).backgroundColor + getComputedStyle(el).backgroundImage,
    );
  expect(await back(), "A weak device should get the solid glass").not.toContain("rgba(38");
  await page.emulateMedia({ contrast: "more" });
  await expect.poll(back, "With more contrast a box is one flat colour").toBe("rgb(7, 13, 25)none");
});
