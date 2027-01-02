import type { Locator, Page } from "@playwright/test";
import { steady } from "@/scripts/scroll/look.mjs";
import { lowest } from "./contrast";
import {
  backToTop,
  bringUp,
  expect,
  finger,
  jumpTo,
  landsOn,
  loseTheCode,
  needsChip,
  playUntil,
  resizeTo,
  scrollToY,
  test,
} from "./site";
import { BOXES, chest, glassOf, harbourIs, lightOn, loseTheChip, partIsStill, worldIs } from "./world";

/** The same promises as in the flat picture, on a real graphics chip. Machines without one, like GitHub's, skip these. */
/** For a test that moves the clock of the page itself */
const OWN_CLOCK = "@own-clock";
test.beforeEach(async ({ page }, { tags }) => {
  await needsChip(page);
  // On a busy computer the world would give up for a slow device, and then a test fails for nothing
  // on purpose: where a clock comes later, this one would stand still and the world would never start. See ownClock()
  if (!tags.includes(OWN_CLOCK)) await steady(page);
});
/** The clock of the test first, and the steady one around it. The other way round the time of the page stands still. */
async function ownClock(page: Page) {
  await page.clock.install();
  await steady(page);
}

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
      `The words in ${box} are too weak on the glass. Make --glass-deep-high and --glass-deep-low denser in app/names.css, or the gleam weaker in components/world/boxes.css.`,
    ).toBeGreaterThanOrEqual(4.5);
    await page.evaluate(() => document.getElementById("worst")?.remove());
  }
});

test("the single skills can be read over the lighthouse and the bright water", async ({ page }) => {
  await page.goto("/");
  await bringUp(page.getByRole("group", { name: "What are you hiring for?" }));
  await harbourIs(page, "sea");
  await page.getByText("Need something else? Pick single skills").click();
  const groups = page.locator("#skills details [role=group]");
  for (const width of [390, 714, 1440]) {
    await resizeTo(page, width, 900);
    for (const group of await groups.all()) {
      await bringUp(group);
      const name = await group.getAttribute("aria-label");
      expect(
        await lowest(page, `#skills details [role=group][aria-label="${name}"]`),
        `The words under ${name} are too weak in a window ${width} wide. See .hb-picks in harbour.css.`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  }
});

/**
 * Waits until the beam runs along the edge of a box. The page notes every move by itself, so none is missed between two looks.
 * The lamp sends its light past every 9 seconds, and the page's own clock brings it: half a turn, and not a moment longer.
 * Call page.clock.install() before opening the page.
 */
async function beamRunsAlong(page: Page, box: string) {
  const places = await lightOn(page, box, "rim").evaluateHandle((rim: HTMLElement) => {
    const all = new Set<string>(),
      watch = new MutationObserver(() => all.add(rim.style.transform));
    watch.observe(rim, { attributeFilter: ["style"] });
    return { all, watch };
  });
  const seen = () => places.evaluate(({ all }) => all.size);
  for (let seconds = 0; seconds < 9 && (await seen()) <= 10; seconds += 0.5) await page.clock.runFor(500);
  await places.evaluate(({ watch }) => {
    watch.disconnect();
  });
  expect(
    await seen(),
    "The beam does not run along the edge of the box. See lightBoxes() in components/world/boxes.ts.",
  ).toBeGreaterThan(10);
}

test(
  "the real light moves over a box, and a box goes calm when the world gives up",
  { tag: OWN_CLOCK },
  async ({ page }) => {
    test.setTimeout(60_000);
    await ownClock(page);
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
    await beamRunsAlong(page, BOXES.contact);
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
    await expect
      .poll(pane, "Someone who asks for less transparency still gets see-through glass")
      .not.toContain("rgba(");
    await transparency.send("Emulation.setEmulatedMedia", { features: [] });
    await loseTheChip(page);
    await worldIs(page, "flat");
    await expect
      .poll(
        () => light("gleam"),
        "The world is gone and its beam still lies on the box. See stop() in components/world/boxes.ts.",
      )
      .toBe(0);
  },
);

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

test("the names of the ships leave their ships and stand below each other when the sea gives up", async ({ page }) => {
  await page.goto("/");
  await worldIs(page, "drawn");
  await jumpTo(page, "#skills");
  await harbourIs(page, "sea");
  const names = page
    .getByRole("group", { name: "Projects, best match first" })
    .getByRole("button", { disabled: false });
  /** How many different left edges the names have: one in a list, several at sea */
  const edges = () => names.evaluateAll((all) => new Set(all.map((el) => el.getBoundingClientRect().left)).size);
  await expect.poll(edges).toBeGreaterThan(2);
  await loseTheChip(page);
  await harbourIs(page, "list");
  await expect.poll(edges, "The list still reads the places that pier.ts wrote for the sea. See harbour.css.").toBe(1);
  for (const name of await names.all()) await expect(name).toBeVisible();
});

/** The same tests on a computer and on a phone */
function onBoth(tests: (device: "a computer" | "a phone") => void) {
  test.describe("on a computer", () => {
    tests("a computer");
  });
  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    tests("a phone");
  });
}

test.describe("the chest with the resume", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // The rest of the night loads when a visitor comes near, and the chest is part of it
    await jumpTo(page, "#contact");
    await worldIs(page, "afloat");
    // On a phone the panel stands before it. At the end of the page everybody sees the chest
    await scrollToY(page, 1e6);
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

  /** Every way to close the resume */
  type Press = (what: Locator) => Promise<void>;
  const WAYS = {
    Escape: (page: Page) => page.keyboard.press("Escape"),
    "the X": (page: Page, press: Press) =>
      press(page.getByRole("dialog", { name: "Resume" }).getByRole("button", { name: "Close" })),
    Back: (page: Page) => page.goBack(),
  };
  /** Is there a mark around the chest itself, and one on its sign? */
  const marks = (page: Page) =>
    chest(page).evaluate((el) => {
      const mark = (part: Element | null) => (part ? getComputedStyle(part).outlineStyle !== "none" : null);
      return { chest: mark(el), sign: mark(el.querySelector("span")) };
    });
  onBoth((device) => {
    test("nobody gets a rectangle in the picture, and the keyboard gets its mark on the sign", async ({ page }) => {
      const box = chest(page),
        sheet = page.getByRole("dialog", { name: "Resume" }),
        hand: Press = (what) => (device === "a phone" ? what.tap() : what.click()),
        keyboard: Press = (what) => what.press("Enter");
      for (const [name, press] of Object.entries({ hand, keyboard }))
        for (const [way, close] of Object.entries(WAYS)) {
          await press(box);
          await expect(sheet).toBeVisible();
          await close(page, press);
          await expect(sheet).toBeHidden();
          await expect(box).toBeFocused();
          expect(await marks(page), `Opened with the ${name}, closed with ${way}. See sheet.ts and chest.css.`).toEqual(
            {
              chest: false,
              sign: name === "keyboard",
            },
          );
        }
    });
  });

  test("the chest is ajar as well after the resume was opened from the menu", async ({ page }) => {
    await page.locator("header").getByRole("link", { name: "Resume", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Resume" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(chest(page)).toHaveAttribute("data-chest", "found");
  });
});

test.describe("Resume in the menu leads to the chest", () => {
  const sheetOf = (page: Page) => page.getByRole("dialog", { name: "Resume" }),
    atTheEnd = (page: Page) =>
      page.evaluate(() => window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 2),
    inBar = (page: Page) => page.locator("header").getByRole("link", { name: "Resume", exact: true }),
    byMenu = async (page: Page) => {
      await page.getByRole("button", { name: "Open menu" }).tap();
      await page.locator("#mobile-menu").getByRole("link", { name: "Resume", exact: true }).tap();
    };

  onBoth((device) => {
    for (const [start, ready] of [
      ["/", (page: Page) => worldIs(page, "drawn")],
      ["/blog", (page: Page) => expect(page.locator("h1")).toBeVisible()],
    ] as const)
      test(`from ${start}, where the resume opens, and Back leads to where the visitor was`, async ({ page }) => {
        await page.goto(start);
        await ready(page);
        await scrollToY(page, 300);
        await (device === "a phone" ? byMenu(page) : inBar(page).click());
        await expect(sheetOf(page)).toBeVisible({ timeout: 20_000 });
        expect(await atTheEnd(page), "The resume opened before the visitor was at the chest. See walk.ts").toBe(true);
        await expect(page).toHaveURL(/\/#contact$/);
        await page.keyboard.press("Escape");
        await expect(sheetOf(page)).toBeHidden();
        await worldIs(page, "afloat");
        await expect(chest(page)).toHaveAttribute("data-chest", "found");
        // The link in the phone menu has gone with its menu
        const keeper = device === "a phone" ? chest(page) : inBar(page);
        await expect(keeper, "The keyboard has lost its place").toBeFocused();
        expect(await atTheEnd(page), "Closing the resume took the visitor away from the chest").toBe(true);
        await page.goBack();
        await expect(page).toHaveURL(new RegExp(`${start}$`));
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300);
      });
  });

  test.describe("on a phone with a slow connection", () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    test("a world that is late keeps nobody waiting for two seconds", { tag: OWN_CLOCK }, async ({ page }) => {
      await ownClock(page);
      await page.goto("/");
      await worldIs(page, "drawn");
      // by words that only stand in the code of the night, where the chest is
      const { back } = await loseTheCode(page, "Q*5.5", true);
      await byMenu(page);
      await page.clock.runFor(2000);
      await expect(sheetOf(page)).toBeVisible();
      expect(await atTheEnd(page)).toBe(true);
      back();
      await worldIs(page, "afloat");
      await page.keyboard.press("Escape");
      await expect(chest(page), "The chest has come in the meantime, and the keyboard belongs there").toBeFocused();
    });
  });

  /** The page's own clock stands still, so the visitor is under way for as long as the test needs */
  const underWay = async (page: Page) => {
    await ownClock(page);
    await page.goto("/");
    await worldIs(page, "drawn");
    await page.clock.pauseAt(Date.now() + 60_000);
    await inBar(page).click();
    await expect(page).toHaveURL(/#contact$/);
    await page.clock.runFor(300);
    expect(await atTheEnd(page)).toBe(false);
  };
  for (const [what, act] of [
    ["a scroll", (page: Page) => page.mouse.wheel(0, -50)],
    ["a key", (page: Page) => page.keyboard.press("ArrowUp")],
    ["a press on the page", (page: Page) => page.mouse.click(700, 500)],
  ] as const)
    test(`${what} on the way to the chest opens the resume at once`, { tag: OWN_CLOCK }, async ({ page }) => {
      await underWay(page);
      await act(page);
      // React may wait up to 300 ms on the page's clock before it shows a part that has just loaded, and begins to count when it can
      await playUntil(page, 2, () => sheetOf(page).isVisible(), `The resume did not open after ${what}.`);
      expect(await atTheEnd(page), "It only opened because the visitor had arrived").toBe(false);
    });
  for (const [what, act] of [
    ["Escape", (page: Page) => page.keyboard.press("Escape")],
    ["Back", (page: Page) => page.goBack()],
    ["another link", (page: Page) => page.getByRole("link", { name: "Debayan.dev" }).first().click()],
  ] as const)
    test(`${what} on the way to the chest calls the resume off`, { tag: OWN_CLOCK }, async ({ page }) => {
      await underWay(page);
      await act(page);
      await page.clock.runFor(3000);
      await expect(inBar(page), "The link still says that the resume is coming").toBeVisible();
      await expect(sheetOf(page)).toBeHidden();
    });
});

test("no light falls on a box before React has it", { tag: OWN_CLOCK }, async ({ page }) => {
  test.setTimeout(60_000);
  await ownClock(page);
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
  // Without light on the real box this test would prove nothing
  await beamRunsAlong(page, BOXES.contact);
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

/** At the end of the page the sign of the chest stands above the links of the footer. Needs ownClock() and a world afloat */
async function signLeavesFooterFree(page: Page, width: number, height: number) {
  const sign = chest(page).getByText("Open my resume"),
    link = page.locator("footer").getByRole("link", { name: "LinkedIn" });
  await resizeTo(page, width, height);
  await scrollToY(page, 1e6);
  // Until the sign has found its place. It never stands quite still: the view sways a little all the time
  await page.clock.runFor(500);
  await expect(chest(page)).toBeVisible({ timeout: 20_000 });
  const [a, b] = [await sign.boundingBox(), await link.boundingBox()];
  expect(
    a && b ? Math.round(b.y - a.y - a.height) : "not there",
    `The sign lies on the links of the footer at ${width}x${height}. See [data-view] of #contact in components/sections/contact.css.`,
  ).toBeGreaterThanOrEqual(0);
}

test(
  "at the end of the page the sign on the chest leaves the footer free, and the panel the menu",
  { tag: OWN_CLOCK },
  async ({ page }) => {
    await ownClock(page);
    await page.goto("/#contact");
    await worldIs(page, "afloat");
    for (const [width, height] of [
      [1112, 834],
      [1180, 820],
      [1194, 834],
      [1280, 800],
      [800, 700],
      [1170, 700],
    ] as const) {
      await signLeavesFooterFree(page, width, height);
      const [menu, panel] = [
        await page.locator("header nav").first().boundingBox(),
        await page.getByRole("heading", { name: "Shall we talk?" }).locator("..").boundingBox(),
      ];
      expect(
        menu && panel ? Math.round(panel.y - menu.y - menu.height) : "not there",
        `The panel lies against the menu at ${width}x${height}. The room below it in contact.css may not be higher than the footer.`,
      ).toBeGreaterThanOrEqual(16);
    }
  },
);

test(
  "in a low, wide window the sign on the chest can be read, and the links below it pressed",
  { tag: OWN_CLOCK },
  async ({ page }) => {
    await ownClock(page);
    // By scrolling: after a link the page holds the beginning of the section for a while, and in so low a window that is not the end
    await page.goto("/");
    await jumpTo(page, "#contact");
    await worldIs(page, "afloat");
    for (const width of [1024, 1440, 1920]) await signLeavesFooterFree(page, width, 480);
  },
);

/** How far the near light is from the far one, in pixels. The world writes it down for a test: both are drawings. */
const apart = (page: Page) =>
  // by class: the stage of the opening has no words of its own
  page.locator("[data-opening]").evaluate((el) => (el.dataset.apart === undefined ? NaN : Number(el.dataset.apart)));
/** The first result. It is a picture of words, and a screen reader meets it with the scroll. */
// by class: the same words stand on the page a second time, for whoever wants less motion
const firstResult = (page: Page) => page.locator('[data-stop="1"]');
const lightsAreReady = (page: Page) =>
  expect(
    firstResult(page),
    "The first result has found no place beside the tower. See lay() in helm.ts.",
  ).toHaveAttribute("data-lay", /large|small/);

test("the mouse brings the two lights in line, the result appears, and it stays", async ({ page }) => {
  await page.goto("/");
  await worldIs(page, "drawn");
  await lightsAreReady(page);
  expect(Math.abs(await apart(page))).toBeGreaterThan(20);
  await expect(firstResult(page)).toBeHidden();
  // An open list has the mouse for itself
  await page.getByRole("button", { name: "Work highlights" }).click();
  await page.mouse.move(300, 300);
  await page.keyboard.press("Escape");
  await expect(firstResult(page)).toBeHidden();
  // The light stands where the mouse is, so the far one is that many pixels further
  let x = 1000;
  await page.mouse.move(x, 560);
  await expect(async () => {
    x -= await apart(page);
    await page.mouse.move(x, 560);
    await expect(firstResult(page)).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  await page.mouse.move(200, 400);
  await scrollToY(page, 200);
  await expect(firstResult(page), "What was found is gone again").toBeVisible();
  const box = await firstResult(page).boundingBox(),
    job = await page.locator("#intro").getByText("Backend engineer").boundingBox();
  expect(box && job && box.x > job.x + 300, "The result lies on the first words").toBe(true);
});

for (const seconds of [0.5, 1, 1.75, 2.5, 3.5])
  test(`a mouse that crosses the window in ${seconds} s finds the first result`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await worldIs(page, "drawn");
    await lightsAreReady(page);
    const began = Date.now();
    for (let way = 0; way < 1;) {
      way = Math.min(1, (Date.now() - began) / (seconds * 1000));
      await page.mouse.move(20 + way * 1400, 300);
    }
    await expect(firstResult(page)).toBeVisible();
  });

test("the arrow keys find the result with few presses, and the page does not move", async ({ page }) => {
  await page.goto("/");
  await worldIs(page, "drawn");
  await lightsAreReady(page);
  const way = (await apart(page)) > 0 ? "ArrowLeft" : "ArrowRight";
  for (let i = 0; i < 2; i++) await page.keyboard.press(way);
  await expect(firstResult(page), "Two presses are not enough").toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

for (const height of [664, 844])
  test.describe(`on a phone ${height} high`, () => {
    test.use({ viewport: { width: 390, height }, isMobile: true, hasTouch: true });
    test("a finger sideways moves the light, and up and down still scrolls the page", async ({ page }) => {
      await page.goto("/");
      await worldIs(page, "drawn");
      await lightsAreReady(page);
      const hand = await finger(page);
      let x = 195;
      await hand.down(x, 470);
      for (let i = 0; i < 60 && (await firstResult(page).isHidden()); i++) {
        // As a visitor does it: towards the line, slower when it is near, and holding still on it
        const left = await apart(page);
        x -= Math.sign(left) * Math.min(6, Math.abs(left));
        await hand.move(x, 470);
        await page.evaluate(() => new Promise(requestAnimationFrame));
      }
      await expect(firstResult(page)).toBeVisible();
      await hand.up();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      // On its way up the result grows, and stays whole on the screen all the time
      const way = await page.evaluate(() => (document.getElementById("intro")?.offsetHeight ?? 0) - window.innerHeight);
      for (const share of [0.07, 0.08, 0.085, 0.09, 0.095, 0.1, 0.12]) {
        await scrollToY(page, way * share);
        await expect(firstResult(page)).toBeInViewport({ ratio: 0.999 });
        await expect
          .poll(
            () => lowest(page, '[data-stop="1"]'),
            `At ${share} of the opening the words lie on the lamp or its beam`,
          )
          .toBeGreaterThanOrEqual(4.5);
      }
      await backToTop(page);
      await hand.drag(195, 560, 0, -300);
      await expect.poll(() => page.evaluate(() => window.scrollY), "The finger no longer scrolls").toBeGreaterThan(100);
    });
  });

test("a result that was found finds its new place when the tablet is turned, also a little further down", async ({
  page,
}) => {
  /** How far from the left and from the top the words were laid, in pixels */
  const laidAt = () =>
    firstResult(page).evaluate((el) =>
      ["--lay-x", "--lay-y"].map((name) => parseFloat(el.style.getPropertyValue(name))),
    );
  /** The tower sways a little, so the place is never the same to the pixel */
  const isAt = async (place: number[]) => (await laidAt()).every((px, i) => Math.abs(px - (place[i] ?? NaN)) < 8);
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/");
  await worldIs(page, "drawn");
  await lightsAreReady(page);
  const upright = await laidAt();
  await resizeTo(page, 1024, 768);
  await expect.poll(() => isAt(upright)).toBe(false);
  const way = (await apart(page)) > 0 ? "ArrowLeft" : "ArrowRight";
  for (let i = 0; i < 2; i++) await page.keyboard.press(way);
  await expect(firstResult(page)).toBeVisible();
  await scrollToY(page, 60);
  await resizeTo(page, 768, 1024);
  await expect
    .poll(() => isAt(upright), "The words stay where the tower stood before. See lookBack() in pilot.ts.")
    .toBe(true);
  await expect(firstResult(page)).toBeVisible();
});

/** What can be pressed and lies partly under the guide bar, its line or its boat, while the page rests here */
const covered = (page: Page) =>
  page.evaluate(() => {
    // by class: this is about what lies on top, whatever it says
    const bar = document.querySelector(".gu")?.getBoundingClientRect(),
      boat = document.querySelector(".gu-boat svg")?.getBoundingClientRect();
    if (!bar || !boat) return ["the bar or its boat is not there"];
    // The line above the bar takes presses as well
    const tops = [new DOMRect(bar.x, bar.y - 7, bar.width, bar.height + 7), boat];
    return [...document.querySelectorAll("main :is(a, button, input, summary, [role=slider]), footer a")].flatMap(
      (el) => {
        const at = el.getBoundingClientRect(),
          under = tops.map((top) =>
            Math.min(at.right, top.right) - Math.max(at.left, top.left) > 1
              ? Math.min(at.bottom, top.bottom) - Math.max(at.top, top.top)
              : 0,
          );
        // Also what has not faded in yet: it will be there in a moment
        return Math.max(...under) > 1 && at.width > 2 && el.checkVisibility({ visibilityProperty: true })
          ? [
              `${(el.getAttribute("aria-label") ?? el.textContent).trim().slice(0, 40)}, ${Math.round(Math.max(...under))} px`,
            ]
          : [];
      },
    );
  });
for (const [width, height] of [
  [360, 740],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1280, 720],
  [1280, 800],
  [1366, 650],
  [1440, 900],
] as const)
  test(`where a chapter rests, nothing to press lies under the guide bar, at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await worldIs(page, "drawn");
    for (const id of ["about", "projects", "skills", "graph", "contact"]) {
      await jumpTo(page, `#${id}`);
      await expect.soft.poll(() => covered(page), `At the beginning of "${id}"`).toEqual([]);
    }
  });

/** Where the results can be read by scrolling alone, in shares of the opening */
const RESULTS = [0.233, 0.467, 0.7];
for (const [width, height] of [
  [1440, 900],
  [1280, 600],
  [390, 664],
  [320, 568],
] as const)
  test(`all three results come by scrolling alone, and can be read, at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await worldIs(page, "drawn");
    const way = await page.evaluate(() => (document.getElementById("intro")?.offsetHeight ?? 0) - window.innerHeight);
    for (const [i, share] of RESULTS.entries()) {
      await scrollToY(page, way * share);
      // by class: a picture of words, one at a time
      const words = page.locator(`[data-stop="${i + 1}"] p`);
      await expect(words.first()).toBeVisible();
      await expect.poll(() => apart(page), `The lights of result ${i + 1} are not in line`).toBe(0);
      for (const part of await words.all()) await expect(part).toBeInViewport({ ratio: 1 });
      expect(await lowest(page, `[data-stop="${i + 1}"]`), `Result ${i + 1} is hard to read`).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });

/** In the night, one chapter before the end: the lamp burns, and "Email me" waits for its light. `gold` is the colour of a lamp that is on. */
async function beforeSunrise(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  // By scrolling, because after a link the page holds its place for a while
  await page.goto("/");
  await jumpTo(page, "#graph");
  await worldIs(page, "afloat");
  return {
    button: page.locator("#contact").getByRole("link", { name: "Email me" }),
    // The button of the first screen is always lit, also while nobody sees it
    gold: await page
      .locator("#intro")
      .getByRole("link", { name: "View projects", includeHidden: true })
      .evaluate((el) => getComputedStyle(el).backgroundColor),
  };
}
for (const [width, height] of [
  [390, 664],
  [320, 640],
] as const)
  test(`on a low phone "Email me" is lit too, although the box hides the tower: ${width}x${height}`, async ({
    page,
  }) => {
    const { button, gold } = await beforeSunrise(page, width, height);
    for (const go of [
      async () => {
        await page.getByRole("button", { name: "Open menu" }).click();
        // by class: the page has links with this name in other places too
        await page.locator("#mobile-menu").getByRole("link", { name: "Contact", exact: true }).click();
      },
      () => jumpTo(page, "#contact"),
    ]) {
      await expect(button).not.toHaveCSS("background-color", gold);
      await go();
      await landsOn(page, "contact");
      await expect(button, "The main button looks switched off. See PATIENCE in last-light.ts.").toHaveCSS(
        "background-color",
        gold,
        { timeout: 5000 },
      );
      await jumpTo(page, "#graph");
    }
  });
for (const [name, width, height] of [
  ["a computer", 1440, 900],
  ["a phone", 390, 664],
] as const)
  test(`at sunrise the light of the lamp goes into the button, on ${name}`, async ({ page }) => {
    const { button, gold } = await beforeSunrise(page, width, height);
    await expect(button, "In the night the lamp of the tower burns, and the button waits").not.toHaveCSS(
      "background-color",
      gold,
    );
    await scrollToY(page, await button.evaluate((el) => el.getBoundingClientRect().top + window.scrollY - 140));
    await expect(button).toBeInViewport();
    await expect(button, "The lamp never went out. See last-light.ts.").toHaveCSS("background-color", gold, {
      timeout: 15_000,
    });
    // Without the world there is no lamp to wait for
    await jumpTo(page, "#graph");
    await expect(button).not.toHaveCSS("background-color", gold);
    await loseTheChip(page);
    await worldIs(page, "flat");
    await expect(button).toHaveCSS("background-color", gold);
  });
