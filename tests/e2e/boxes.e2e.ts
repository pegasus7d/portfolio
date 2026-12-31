import { expect, jumpTo, test } from "./site";

/** Presses through a box's choices, quickly and slowly, and looks at every frame: how many contents can be seen, and does anything jump? */
const CASES = [
  { name: "career card", box: ".vy-jobs", contents: ".vy-jobs > article", buttons: ".vy-port", room: true },
  { name: "project card", box: ".sw article", contents: ".sw-words", buttons: ".sw-tabs button:not(.sw-pause)", room: true },
  { name: "ranked card", box: ".hb-card", contents: ".hb-answer", buttons: ".hb-roles button", room: false },
  { name: "systems", box: ".fl-sky", contents: ".fl-sky ol", buttons: ".fl-tabs button", room: true },
];
for (const { name, box, contents, buttons, room } of CASES) {
  test(`one content at a time in the box: ${name}`, async ({ page }) => {
    await page.goto("/");
    await jumpTo(page, box);
    const seen = await page.evaluate(async ([box, contents, buttons]) => {
      const press = [...document.querySelectorAll<HTMLElement>(buttons)], pane = document.querySelector<HTMLElement>(box);
      if (!pane || press.length < 2) throw new Error(`${box} or its buttons are not on the page`);
      const visible = (el: Element) => Number(getComputedStyle(el).opacity);
      const shown = () => [...document.querySelectorAll<HTMLElement>(contents)].filter((el) => visible(el) > 0.02 && getComputedStyle(el).visibility !== "hidden");
      const waits = [900, 90, 150, 900], places = new Set<number>(), pages = new Set<number>(), jumps: string[] = [];
      let most = 0, before = "", turns = 0, next = 0, n = 0;
      for (const end = performance.now() + 4000; performance.now() < end;) {
        if (performance.now() > next) { press[(n + 1) % press.length].click(); next = performance.now() + waits[n++ % waits.length]; }
        await new Promise(requestAnimationFrame);
        const now = shown(), words = now.map((el) => el.innerText).join();
        most = Math.max(most, now.length);
        // New words may only take the place of old ones that can no longer be seen
        if (words && before && words !== before && now.some((el) => visible(el) > 0.4)) jumps.push(words.slice(0, 40));
        if (words !== before) turns++;
        before = words;
        places.add(Math.round(pane.getBoundingClientRect().top + window.scrollY));
        pages.add(document.documentElement.scrollHeight);
      }
      return { most, jumps, turns, places: places.size, pages: pages.size };
    }, [box, contents, buttons]);
    expect(seen.turns, "The buttons changed nothing, so this test saw nothing").toBeGreaterThan(3);
    expect(seen.most, "Two contents were visible at once, with their words on top of each other. See .box-each in components/world/boxes.css.").toBe(1);
    expect(seen.jumps, "New words replaced old ones that could still be read. The old ones leave first, see hooks/useTurn.ts.").toEqual([]);
    expect(seen.places, "The box itself moved while its content changed").toBe(1);
    if (room) expect(seen.pages, "The page below moved. The box keeps the room of its tallest content, see components/world/Lit.tsx.").toBe(1);
  });
}

test("the career card is only as tall as its words", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, ".vy-jobs");
  for (const port of [0, 1, 2, 3]) {
    await page.locator(".vy-port").nth(port).click();
    await expect.poll(() => page.locator(".vy-jobs").evaluate((el) => Math.abs((el.querySelector(".lit")?.getBoundingClientRect().height ?? 0) - (el.querySelector("article[data-on]")?.getBoundingClientRect().height ?? 0))),
      `The box around port ${port + 1} is not the height of its words. See fit in components/world/Lit.tsx.`).toBeLessThan(2);
  }
});

test("weak devices get solid boxes, and more contrast makes them one flat colour", async ({ page }) => {
  await page.goto("/");
  const back = () => page.locator(".sw article > .lit").evaluate((el) => getComputedStyle(el).backgroundColor + getComputedStyle(el).backgroundImage);
  expect(await back(), "A weak device should get the solid glass").not.toContain("rgba(38");
  await page.emulateMedia({ contrast: "more" });
  await expect.poll(back, "With more contrast a box is one flat colour").toBe("rgb(7, 13, 25)none");
});
