import type { Locator, Page } from "@playwright/test";
import { lowest } from "./contrast";
import { bringUp, expect, jumpTo, landsOn, needsChip, scrollToY, test } from "./site";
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
    expect(
      await lowest(page, box),
      `The words in ${box} are too weak on the glass. Make --glass-deep-high and --glass-deep-low denser in app/globals.css, or the gleam weaker in components/world/boxes.css.`,
    ).toBeGreaterThanOrEqual(4.5);
    await page.evaluate(() => document.getElementById("worst")?.remove());
  }
});

test("the real light moves over a box, and a box goes calm when the world gives up", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, `${BOXES.contact} a`);
  await worldIs(page, "afloat");
  const light = (part: string) =>
    lightOn(page, BOXES.contact, part).evaluate((el) => Number(getComputedStyle(el).opacity));
  await expect
    .poll(
      () => light("dawn"),
      "It is morning in the world but not on the box. See lightBoxes() in components/world/boxes.ts.",
    )
    .toBeGreaterThan(0.95);
  const places = new Set<string>();
  await expect
    .poll(async () => {
      places.add(await lightOn(page, BOXES.contact, "rim").evaluate((el: HTMLElement) => el.style.transform));
      return places.size;
    }, "The beam does not run along the edge of the box.")
    .toBeGreaterThan(3);
  const pane = () =>
    glassOf(page, BOXES.contact).evaluate(
      (el) => getComputedStyle(el).backgroundImage + getComputedStyle(el, "::before").content,
    );
  expect(await pane(), "With the world behind it a box lets some of it through").toContain("rgba(");
  await page.emulateMedia({ contrast: "more" });
  await expect
    .poll(
      pane,
      "Someone who asks for more contrast still gets see-through glass. A rule in components/world/boxes.css is stronger than the calm version.",
    )
    .toBe("nonenone");
  await page.emulateMedia({ contrast: "no-preference" });
  const transparency = await page.context().newCDPSession(page);
  await transparency.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  });
  await expect.poll(pane, "Someone who asks for less transparency still gets see-through glass").not.toContain("rgba(");
  await transparency.send("Emulation.setEmulatedMedia", { features: [] });
  await loseTheChip(page);
  await worldIs(page, "flat");
  await expect
    .poll(
      () => light("gleam"),
      "The world is gone and its beam still lies on the box. See stop() in components/world/boxes.ts.",
    )
    .toBe(0);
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
  await expect
    .poll(
      async () => Math.abs((await top()) - before),
      "The page got shorter and took the reader to another chapter. See keepPlace() in components/world/course.ts.",
    )
    .toBeLessThan(8);
  await harbourIs(page, "list");
});

test.describe("the chest with the resume", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // The rest of the night loads when a visitor comes near, and the chest is part of it
    await jumpTo(page, "#contact");
    await expect(chest(page)).toBeVisible({ timeout: 20_000 });
    await expect(chest(page), "Nobody has opened it yet, so its lid should be shut").toHaveAttribute(
      "data-chest",
      "new",
    );
  });

  for (const [name, open] of [
    ["a press", (page: Page) => chest(page).click()],
    ["Enter", (page: Page) => chest(page).press("Enter")],
    ["the space bar", (page: Page) => chest(page).press("Space")],
  ] as const) {
    test(`${name} opens it, and it stays ajar after closing`, async ({ page }) => {
      const box = chest(page),
        sheet = page.getByRole("dialog", { name: "Resume" });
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
  await page.goto("/#contact");
  await worldIs(page, "drawn");
  await jumpTo(page, BOXES.contact);
  // The built site hands all its parts to React at once, so a late one is made here: a copy of a box as the server sends it, unknown to React
  await glassOf(page, BOXES.contact).evaluate((glass) => {
    const late = document.createElement("div");
    late.id = "late";
    late.style.cssText = "position: fixed; inset: 120px";
    const copy = document.importNode(glass, true);
    copy.querySelectorAll("[data-part]").forEach((part) => part.removeAttribute("style"));
    late.append(copy);
    document.body.append(late);
  });
  const rim = (box: string) => lightOn(page, box, "rim").evaluate((el: HTMLElement) => el.style.transform);
  const places = new Set<string>();
  await expect
    .poll(async () => {
      places.add(await rim(BOXES.contact));
      return places.size;
    }, "The beam does not move over the contact box, so this test saw no light")
    .toBeGreaterThan(3);
  const early = await lightOn(page, "#late", "rim")
    .or(lightOn(page, "#late", "gleam"))
    .or(lightOn(page, "#late", "left"))
    .evaluateAll((parts) => parts.filter((part) => part.hasAttribute("style")).length);
  expect(
    early,
    "Light was written on a box that React has not taken over, so React would report that the page does not match. Only a box that called readyToBeLit() may be lit, see components/world/boxes.ts.",
  ).toBe(0);
});

test("the world leaves without a false alarm, and is there again after Back", async ({ page }) => {
  await page.goto("/");
  await worldIs(page, "drawn");
  await jumpTo(page, "#projects");
  await worldIs(page, "afloat");
  // Any message in the console fails this test: the page used to report that the island has nowhere to land
  await page
    .locator("#projects")
    .getByRole("link", { name: /^Try it/ })
    .first()
    .click();
  await expect(page.locator("h1")).toHaveText("AI Workspace");
  await page.goBack();
  await worldIs(page, "afloat");
});

test("an open resume stays open when the graphics chip gives out, and the keyboard is not lost after it", async ({
  page,
}) => {
  await page.goto("/");
  await jumpTo(page, "#contact");
  await expect(chest(page)).toBeVisible({ timeout: 20_000 });
  await chest(page).press("Enter");
  const sheet = page.getByRole("dialog", { name: "Resume" });
  await expect(sheet).toBeVisible();
  await loseTheChip(page);
  await worldIs(page, "flat");
  await expect(chest(page), "Without the world there is no chest").toHaveCount(0);
  await expect(sheet, "The reader was in the middle of the resume").toBeVisible();
  await expect(sheet).toContainText("Cimba.ai");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(
    page.locator("header").getByRole("link", { name: "Resume", exact: true }),
    "The chest is gone, so the keyboard should be on the other way to the resume",
  ).toBeFocused();
});

test("two presses on two links open one resume", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, "#contact");
  await expect(chest(page)).toBeVisible({ timeout: 20_000 });
  // Slow, so the second press comes before the resume is there
  let asked = 0,
    go: () => void = () => undefined;
  const slow = new Promise<void>((done) => {
    go = done;
  });
  await page.route(/_next\/static\/.*\.js/, async (file) => {
    asked++;
    await slow;
    await file.continue();
  });
  await page.locator("header").getByRole("link", { name: "Resume", exact: true }).click();
  await chest(page).click();
  await expect.poll(() => asked, "The resume was already loaded, so this test proves nothing").toBeGreaterThan(0);
  go();
  await expect(page.getByRole("dialog", { name: "Resume" })).toHaveCount(1);
  await expect(page.getByRole("dialog", { name: "Resume" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Resume" }), "A second resume lay under the first").toHaveCount(0);
});

for (const [width, height] of [
  [1112, 834],
  [1180, 820],
  [1194, 834],
  [1280, 800],
] as const) {
  test(`the sign on the chest leaves the links of the footer free, ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await jumpTo(page, "#contact");
    await scrollToY(page, 1e6);
    await expect(chest(page)).toBeVisible({ timeout: 20_000 });
    await partIsStill(chest(page), "The chest");
    const sign = chest(page).getByText("Open my resume"),
      link = page.locator("footer").getByRole("link", { name: "LinkedIn" });
    await expect
      .poll(async () => {
        const a = await sign.boundingBox(),
          b = await link.boundingBox();
        return a && b ? Math.round(b.y - a.y - a.height) : "not there";
      }, "The sign lies on the links of the footer. See [data-view] of #contact in components/world/scene.css.")
      .toBeGreaterThanOrEqual(0);
  });
}

/** Where the star stands, and by how many pixels its words leave the screen. A star that has moved out of view says nothing. */
const starNow = (star: Locator) =>
  star.evaluate((el) => {
    // by class: drawn in the sky. A screen reader finds the same words in a list
    const [light, words] = [".hl-star", ".hl-words"].map((name) => el.querySelector(name)?.getBoundingClientRect());
    if (!light || !words) throw new Error("A star has lost its light or its words. See Highlights.tsx.");
    const over = Math.max(-words.left, words.right - window.innerWidth, -words.top, words.bottom - window.innerHeight);
    return {
      x: light.left + light.width / 2,
      y: light.top + light.height / 2,
      cutOff: getComputedStyle(el).visibility === "visible" ? Math.round(Math.max(0, over)) : 0,
    };
  });
/** A phone, upright and on its side. Every other size is tried in tests/logic/starwords.test.ts, in no time. */
for (const [width, height] of [
  [390, 844],
  [844, 390],
] as const)
  test.describe(`on a touch screen of ${width}x${height}`, () => {
    test.use({ viewport: { width, height }, isMobile: true, hasTouch: true });
    test("the words of every star are whole on the screen", async ({ page }) => {
      test.setTimeout(60_000);
      await page.goto("/");
      await worldIs(page, "drawn");
      const way = await page.evaluate(() => (document.getElementById("intro")?.offsetHeight ?? 0) - window.innerHeight);
      const stars = page.locator("[data-secret]"); // by class: see starNow() above
      await expect(stars).toHaveCount(7);
      for (let i = 0; i < 7; i++) {
        const star = stars.nth(i),
          // One star at the start, and two for each of the three results
          place = (i / 6) * 0.7;
        await scrollToY(page, way * place);
        await expect(star).toHaveCSS("visibility", "visible");
        await expect(async () => {
          const { x, y } = await starNow(star);
          // On its side a phone has a star right behind the menu. The light reaches it from just below as well
          await page.touchscreen.tap(x, Math.max(y, 76));
          await expect(star).toHaveAttribute("data-found", "", { timeout: 1500 });
        }).toPass({ timeout: 15_000 });
        // Also a little further on: the star goes on moving with the camera
        for (const more of [0, 0.04]) {
          await scrollToY(page, way * (place + more));
          await partIsStill(star, `Star ${i + 1}`);
          expect(
            (await starNow(star)).cutOff,
            `So many pixels of the words of star ${i + 1} are cut off. See components/lighthouse/starwords.ts.`,
          ).toBe(0);
        }
      }
    });
  });
