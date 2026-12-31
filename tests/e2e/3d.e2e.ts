import { lowest } from "./contrast";
import type { Page } from "@playwright/test";
import { bringUp, expect, jumpTo, landsOn, needsChip, test } from "./site";
import { BOXES, chest, glassOf, harbourIs, lightOn, loseTheChip, partIsStill, worldIs } from "./world";

/** The same promises as in the flat picture, on a real graphics chip. Machines without one, like GitHub's, skip these. */
test.beforeEach(({ page }) => needsChip(page));

test("the island is drawn, and the opening is gone once the map is up", async ({ page }) => {
  await page.goto("/");
  await worldIs(page, "drawn");
  await jumpTo(page, "#about");
  await expect(page.locator("#intro h1")).toBeHidden();
  await expect(page.getByRole("button", { name: "Work highlights" })).toBeHidden();
  await page.locator("header").getByRole("link", { name: "Contact", exact: true }).click();
  await landsOn(page, "contact");
});

test("the harbour is drawn, and a role brings its best ships in", async ({ page }) => {
  await page.goto("/");
  await bringUp(page.getByRole("group", { name: "What are you hiring for?" }));
  await harbourIs(page, "sea");
  await page.getByRole("button", { name: "Platform", exact: true }).click();
  const best = page.getByRole("group", { name: "Projects, best match first" }).locator("button[data-place='1']"); // by class: the place of a ship is only drawn
  await expect(best).toBeVisible();
  await expect(best).toContainText("Distributed");
});

test("words on night glass can always be read, also while the beam passes", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, BOXES.project);
  await worldIs(page, "afloat");
  for (const box of Object.values(BOXES)) {
    await bringUp(page.locator(box));
    await partIsStill(page.locator(box), `The box ${box}`);
    // The worst moment: every light on at once, at full strength, where the words begin
    await glassOf(page, box).evaluate((lit) => {
      const style = document.createElement("style");
      style.id = "worst";
      style.textContent = `.lit [data-part="gleam"], .lit [data-part="rim"] { opacity: 1 !important; transform: translateX(-25%) !important; } .lit [data-part="flash"] { opacity: .4 !important; }`;
      lit.ownerDocument.head.append(style);
    });
    expect(await lowest(page, box), `The words in ${box} are too weak on the glass. Make --glass-deep-high and --glass-deep-low denser in app/globals.css, or the gleam weaker in components/world/boxes.css.`).toBeGreaterThanOrEqual(4.5);
    await page.evaluate(() => document.getElementById("worst")?.remove());
  }
});

test("the real light moves over a box, and a box goes calm when the world gives up", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, `${BOXES.contact} a`);
  await worldIs(page, "afloat");
  const light = (part: string) => lightOn(page, BOXES.contact, part).evaluate((el) => Number(getComputedStyle(el).opacity));
  await expect.poll(() => light("dawn"), "It is morning in the world but not on the box. See lightBoxes() in components/world/boxes.ts.").toBeGreaterThan(0.95);
  const places = new Set<string>();
  await expect.poll(async () => { places.add(await lightOn(page, BOXES.contact, "rim").evaluate((el: HTMLElement) => el.style.transform)); return places.size; }, "The beam does not run along the edge of the box.").toBeGreaterThan(3);
  const pane = () => glassOf(page, BOXES.contact).evaluate((el) => getComputedStyle(el).backgroundImage + getComputedStyle(el, "::before").content);
  expect(await pane(), "With the world behind it a box lets some of it through").toContain("rgba(");
  await page.emulateMedia({ contrast: "more" });
  await expect.poll(pane, "Someone who asks for more contrast still gets see-through glass. A rule in components/world/boxes.css is stronger than the calm version.").toBe("nonenone");
  await page.emulateMedia({ contrast: "no-preference" });
  const transparency = await page.context().newCDPSession(page);
  await transparency.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
  await expect.poll(pane, "Someone who asks for less transparency still gets see-through glass").not.toContain("rgba(");
  await transparency.send("Emulation.setEmulatedMedia", { features: [] });
  await loseTheChip(page);
  await worldIs(page, "flat");
  await expect.poll(() => light("gleam"), "The world is gone and its beam still lies on the box. See stop() in components/world/boxes.ts.").toBe(0);
});

test("a reader keeps their place when the graphics chip gives out", async ({ page }) => {
  await page.goto("/");
  await worldIs(page, "drawn");
  await jumpTo(page, "#graph");
  const top = () => page.locator("#graph").evaluate((el) => Math.round(el.getBoundingClientRect().top));
  await partIsStill(page.locator("#graph"), "The chapter about systems");
  const before = await top();
  await loseTheChip(page);
  await worldIs(page, "flat");
  await expect.poll(async () => Math.abs((await top()) - before), "The page got shorter and took the reader to another chapter. See keepPlace() in components/world/course.ts.").toBeLessThan(8);
  await harbourIs(page, "list");
});

test.describe("the chest with the resume", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // The rest of the night loads when a visitor comes near, and the chest is part of it
    await jumpTo(page, "#contact");
    await expect(chest(page)).toBeVisible({ timeout: 20_000 });
    await expect(chest(page), "Nobody has opened it yet, so its lid should be shut").toHaveAttribute("data-chest", "new");
  });

  for (const [name, open] of [
    ["a press", (page: Page) => chest(page).click()],
    ["Enter", (page: Page) => chest(page).press("Enter")],
    ["the space bar", (page: Page) => chest(page).press("Space")],
  ] as const) {
    test(`${name} opens it, and it stays ajar after closing`, async ({ page }) => {
      const box = chest(page), sheet = page.getByRole("dialog", { name: "Resume" });
      await open(page);
      await expect(sheet, `${name} should open the resume from the chest`).toBeVisible();
      await expect(sheet).toContainText("Cimba.ai");
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await expect(box, "The keyboard should be back on the chest").toBeFocused();
      await expect(box, "Once found, the chest should stay a little open").toHaveAttribute("data-chest", "found");
    });
  }

  test("the chest is ajar as well after the resume was opened from the menu", async ({ page }) => {
    await page.locator("header").getByRole("link", { name: "Resume", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Resume" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(chest(page)).toHaveAttribute("data-chest", "found");
  });
});

test("no light falls on a box before React has it", async ({ page }) => {
  // The career chart is held back, as on a slow line, until the world is there and has lit the menu
  let arrive = () => {}, held = 0;
  const later = new Promise<void>((go) => { arrive = go; });
  await page.route("**/_next/static/chunks/*.js", async (route) => {
    const answer = await route.fetch(), body = await answer.text();
    if (body.includes("vy-jobs")) { held++; await later; }
    await route.fulfill({ response: answer, body });
  });
  /** React leaves a mark on every element it has taken over */
  const taken = (box: string) => glassOf(page, box).evaluate((el) => Object.keys(el).some((key) => key.startsWith("__reactFiber$")));
  const light = (box: string) => lightOn(page, box, "rim").evaluate((el: HTMLElement) => el.style.opacity);
  await page.goto("/#about");
  await jumpTo(page, BOXES.career);
  await expect.poll(() => light("header nav"), { message: "The menu is not lit, so this test saw no light at all", timeout: 20_000 }).not.toBe("");
  expect(await taken(BOXES.career), `The career card was not late (${held} files held back), so this test proves nothing`).toBe(false);
  expect(await light(BOXES.career), "Light was written on a box that React had not taken over yet, so React reports that the page does not match. Only a box that called readyToBeLit() may be lit, see components/world/boxes.ts.").toBe("");
  arrive();
  await expect.poll(() => light(BOXES.career), "The career card has arrived and stays dark. See readyToBeLit() in components/world/Lit.tsx.").not.toBe("");
});
