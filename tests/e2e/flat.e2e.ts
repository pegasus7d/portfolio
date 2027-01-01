import type { Page } from "@playwright/test";
import { bringUp, expect, jumpTo, playUntil, slowFrames, test } from "./site";

/** The plain lighthouse that weak devices get. When it cannot be drawn either, the night sky of the page is enough. */
// by class: a picture without words
const picture = (page: Page) => page.locator("#intro canvas");
const title = (page: Page) => expect(page.getByRole("heading", { level: 1, name: "Debayan Biswas" })).toBeVisible();

/** This test tells the page that the busy moment is over */
const FREE = "free-again";
/** A call to the graphics chip, and the wrong answer that some old devices give */
const FAULTS = [
  { what: "the device has no graphics chip", call: "", answer: null },
  { what: "the picture's code is refused", call: "getShaderParameter", answer: false },
  { what: "the parts of that code do not fit together", call: "getProgramParameter", answer: false },
];
for (const { what, call, answer } of FAULTS) {
  test(`the first screen is whole when ${what}`, async ({ page }) => {
    await page.addInitScript(
      ({ call, answer }) => {
        const real = HTMLCanvasElement.prototype.getContext,
          asked = () => {
            document.documentElement.dataset.asked = "";
            return answer;
          };
        if (call) Object.assign(WebGL2RenderingContext.prototype, { [call]: asked });
        else
          Object.assign(HTMLCanvasElement.prototype, {
            getContext(this: HTMLCanvasElement, kind: string, how?: object): unknown {
              return kind === "webgl2" ? asked() : real.call(this, kind, how);
            },
          });
      },
      { call, answer },
    );
    await page.goto("/");
    await expect(page.locator("html"), "Nobody asked for the picture, so this test saw nothing").toHaveAttribute(
      "data-asked",
      "",
    ); // by class: only a mark of this test
    await page.evaluate(async () => {
      for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame);
    });
    await title(page);
    await expect(picture(page)).toHaveCSS("opacity", "0");
  });
}

test("a lighthouse that was too slow at first is tried again, and then turns", async ({ page }) => {
  // Until the test says that the busy moment is over, each look at the picture seems to take 80 ms
  await page.addInitScript((free) => {
    const look = WebGL2RenderingContext.prototype.readPixels,
      now = performance.now.bind(performance);
    let late = 0,
      busy = true;
    window.addEventListener(
      free,
      () => {
        busy = false;
      },
      { once: true },
    );
    Object.assign(performance, { now: () => now() + late });
    Object.assign(WebGL2RenderingContext.prototype, {
      readPixels(this: WebGL2RenderingContext, ...all: unknown[]): unknown {
        if (busy) late += 80;
        return Reflect.apply(look, this, all);
      },
    });
  }, FREE);
  await page.goto("/");
  await expect(picture(page)).toHaveCSS("opacity", "1");
  // by class: the light on the name follows the beam
  const beam = () => page.locator(".beam-text").evaluate((el: HTMLElement) => el.style.getPropertyValue("--beam-x")),
    before = await beam();
  await page.evaluate(async () => {
    for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame);
  });
  expect(await beam(), "The device was busy, so the picture should stand still first").toBe(before);
  await page.evaluate((free) => window.dispatchEvent(new Event(free)), FREE);
  await expect
    .poll(
      beam,
      "One busy moment leaves the lighthouse standing still for ever. See retries in components/lighthouse/flat.ts.",
    )
    .not.toBe(before);
});

test("a lighthouse that becomes too slow is drawn with fewer dots, and keeps turning", async ({ page }) => {
  await slowFrames(page);
  await page.goto("/");
  await expect(picture(page)).toHaveCSS("opacity", "1");
  // The window is 1280 wide. Half of that is the least, so the lighthouse can still be recognised
  await expect
    .poll(
      () => picture(page).evaluate((el: HTMLCanvasElement) => el.width),
      "The picture keeps all its dots on a device that cannot draw them in time. See slow in components/lighthouse/flat.ts.",
    )
    .toBe(640);
});

test.describe("in Safari, which never says when it is idle", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, "requestIdleCallback");
      const make = WebGL2RenderingContext.prototype.createProgram;
      Object.assign(WebGL2RenderingContext.prototype, {
        createProgram(this: WebGL2RenderingContext) {
          document.documentElement.dataset.drawing = "";
          return make.call(this);
        },
      });
    });
  });
  const drawing = (page: Page) => page.locator("html[data-drawing]"); // by class: the moment when it begins to draw

  test("the plain lighthouse is drawn as well", async ({ page }) => {
    await page.goto("/");
    await expect(picture(page)).toHaveCSS("opacity", "1");
    await expect(drawing(page)).toHaveCount(1);
  });

  test("leaving the page at once calls the picture off", async ({ page }) => {
    // What waits for 300 ms is kept here, until the test lets it go. Others wait that long too, but not once the canvas is there
    await page.addInitScript((name) => {
      const { setTimeout: later, clearTimeout: off } = window,
        waiting = new Map<unknown, () => void>();
      let last = 0;
      const count = () => {
        if (document.querySelector("#intro canvas") || "waits" in document.documentElement.dataset)
          document.documentElement.dataset.waits = String(waiting.size);
      };
      Object.assign(window, {
        setTimeout: (then: () => void, ms = 0, ...all: unknown[]) => {
          if (ms !== 300) return later(then, ms, ...all);
          const id = --last;
          waiting.set(id, then);
          count();
          return id;
        },
        clearTimeout: (id?: number) => {
          if (waiting.delete(id)) count();
          else off(id);
        },
      });
      window.addEventListener(
        name,
        () => {
          for (const then of waiting.values()) then();
        },
        { once: true },
      );
    }, FREE);
    await page.goto("/");
    const html = page.locator("html"); // by class: only marks of this test
    await expect(html, "The picture never waited for a free moment, so this test saw nothing").toHaveAttribute(
      "data-waits",
      /[1-9]/,
    );
    await page.getByRole("banner").getByRole("link", { name: "Blog", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: /blog/i })).toBeVisible();
    await expect(
      html,
      "The picture of the page that is gone still waits to be drawn. See lib/idle.ts.",
    ).toHaveAttribute("data-waits", "0");
    await page.evaluate((name) => window.dispatchEvent(new Event(name)), FREE);
    await expect(
      drawing(page),
      "The picture of a page that is gone is still being drawn. See lib/idle.ts.",
    ).toHaveCount(0);
  });
});

/** How tall every section of the home page is */
const heights = (page: Page) =>
  page
    .locator("main section[id]")
    .evaluateAll((all) =>
      Object.fromEntries(all.map((el) => [el.id, el instanceof HTMLElement ? el.offsetHeight : 0])),
    );
for (const width of [320, 390, 768]) {
  test.describe(`a screen ${width} wide`, () => {
    test.use({ viewport: { width, height: 844 } });
    test("no section changes its height when the scripts arrive late", async ({ page }) => {
      let arrive = () => {};
      const late = new Promise<void>((done) => {
        arrive = done;
      });
      await page.route("**/_next/static/**/*.js*", async (route) => {
        await late;
        await route.continue();
      });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await page.evaluate(() => document.fonts.ready);
      const before = await heights(page);
      arrive();
      // by class: the harbour shows its list only after React has it, and then the page is the plain one for good
      await expect(page.locator(".world")).toHaveAttribute("data-world", "flat");
      await expect
        .poll(() =>
          page.locator("main").evaluate((el) => Object.keys(el).some((key) => key.startsWith("__reactFiber$"))),
        )
        .toBe(true);
      await page.evaluate(async () => {
        for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame);
      });
      expect(
        await heights(page),
        "The page moves under someone who already reads it. Decide before the first paint what this visitor gets, see OneWorld.tsx.",
      ).toEqual(before);
    });
    test("a visitor who comes from another page sees only the plain page", async ({ page }) => {
      await page.goto("/blog");
      // Written down in every frame, so one that is seen for a moment only counts too
      const seen = page.evaluate(async () => {
        const all: number[] = [];
        while (all.length < 30) {
          const part = document.getElementById("projects");
          if (part) all.push(part.offsetHeight);
          await new Promise(requestAnimationFrame);
        }
        return [...new Set(all)];
      });
      await page
        .locator("header")
        .getByRole("link", { name: /^Debayan/ })
        .click();
      expect(
        await seen,
        "The page shrinks after it was shown. See the first effect in components/world/OneWorld.tsx.",
      ).toHaveLength(1);
    });
    test("the page below the map stays where it is while the demo in the card plays", async ({ page }) => {
      await page.clock.install();
      await page.goto("/");
      await jumpTo(page, "#about");
      // The boat would sail on before the demo has played to its end
      await page.getByRole("button", { name: /^IIT/ }).click();
      await bringUp(page.getByRole("slider", { name: "Month" }));
      const about = page.locator("#about"),
        tall = () => about.evaluate((el: HTMLElement) => el.offsetHeight),
        before = await tall(),
        seen = new Set<number>();
      let worked = false;
      await playUntil(
        page,
        15,
        async () => {
          seen.add(await tall());
          worked ||= await about.getByText(/working at OneLot/).isVisible();
          return worked && about.getByText(/^Two internships during/).isVisible();
        },
        "The demo of the years never played, so this test saw nothing.",
      );
      expect(
        [...seen],
        "The sentence below the demo needs more or fewer lines, and everything below goes up and down with it. See Years in components/play/JobDemos.tsx.",
      ).toEqual([before]);
    });
  });
}
