import type { Page } from "@playwright/test";
import { steady } from "@/scripts/scroll/look.mjs";
import {
  bringUp,
  expect,
  jumpTo,
  landsOn,
  loseTheCode,
  needsChip,
  playUntil,
  scrollToY,
  slowFrames,
  test,
} from "./site";
import { harbourIs, loseTheChip, worldIs } from "./world";

/** The 3D world on devices that cannot keep up with it, and when it breaks. The page has to be whole without it. */
test.beforeEach(({ page }) => needsChip(page));

/** How often the graphics chip is asked to draw in this many frames */
const picturesIn = (page: Page, frames: number) =>
  page.evaluate(async (many) => {
    let drawn = 0;
    const real = WebGL2RenderingContext.prototype.drawElements;
    Object.assign(WebGL2RenderingContext.prototype, {
      drawElements(this: WebGL2RenderingContext, ...all: Parameters<typeof real>) {
        drawn++;
        real.apply(this, all);
      },
    });
    for (let i = 0; i < many; i++) await new Promise(requestAnimationFrame);
    Object.assign(WebGL2RenderingContext.prototype, { drawElements: real });
    return drawn;
  }, frames);

const CHIPS = [
  { what: "no graphics chip at all", name: "", lacks: "webgl2" },
  { what: "a processor that only pretends to be a graphics chip", name: "Google SwiftShader", lacks: "" },
];
for (const { what, name, lacks } of CHIPS) {
  test(`a device with ${what} gets the whole page without the world`, async ({ page }) => {
    await page.addInitScript(
      ({ chip, lacks }) => {
        const real = HTMLCanvasElement.prototype.getContext,
          tell = WebGL2RenderingContext.prototype.getParameter;
        if (chip)
          Object.assign(WebGL2RenderingContext.prototype, {
            getParameter(this: WebGL2RenderingContext, what: number): unknown {
              return what === 0x9246 || what === this.RENDERER ? chip : tell.call(this, what);
            },
          });
        else
          Object.assign(HTMLCanvasElement.prototype, {
            getContext(this: HTMLCanvasElement, kind: string, how?: object): unknown {
              return kind === lacks ? null : real.call(this, kind, how);
            },
          });
      },
      { chip: name, lacks },
    );
    await page.goto("/");
    await worldIs(page, "flat");
    await expect(page.getByRole("heading", { level: 1, name: "Debayan Biswas" })).toBeVisible();
    await bringUp(page.getByRole("group", { name: "What are you hiring for?" }));
    await harbourIs(page, "list");
  });
}

test("the extras of the night come one by one, and leave before the picture gets softer", async ({ page }) => {
  // The fast clock draws every picture, and that takes longer while others use the graphics chip
  test.setTimeout(90_000);
  await page.clock.install();
  // From the mark on, every picture comes 40 ms after the one before it, as on a phone that is suddenly busy
  await page.addInitScript(() => {
    const ask = window.requestAnimationFrame.bind(window);
    let late = 0,
      last = 0;
    Object.assign(window, {
      requestAnimationFrame: (then: FrameRequestCallback) =>
        ask((now) => {
          if (now > last && document.documentElement.dataset.late) late += 24;
          last = now;
          then(now + late);
        }),
    });
  });
  await page.goto("/");
  await worldIs(page, "drawn");
  // by class: the picture has no words
  const world = page.locator(".world"),
    canvas = world.locator("canvas"),
    carried = async () => Number(await world.getAttribute("data-carries")),
    wide = () => canvas.evaluate((el: HTMLCanvasElement) => el.width);
  const seen = new Set([await carried()]);
  await playUntil(
    page,
    60,
    async () => {
      seen.add(await carried());
      return seen.has(5);
    },
    "The extras never came. See offer() in lib/sharpness.ts.",
  );
  expect([...seen], "They should come one after the other, and the first picture should have none").toEqual([
    0, 1, 2, 3, 4, 5,
  ]);
  const sharp = await wide();
  await page.evaluate(() => {
    document.documentElement.dataset.late = "yes";
  });
  await playUntil(page, 20, async () => (await carried()) === 0, "A busy phone keeps its extras.");
  expect(await wide(), "The picture got softer although there were extras to leave out").toBe(sharp);
  await expect.poll(wide, "Without extras the picture itself has to give way").toBeLessThan(sharp);
});

test("a slow device first gets a softer picture, and then the plain page", async ({ page }) => {
  await slowFrames(page);
  await page.goto("/");
  await worldIs(page, "drawn");
  // by class: the picture has no words
  const canvas = page.locator(".world canvas"),
    wide = () => canvas.evaluate((el: HTMLCanvasElement) => el.width);
  const sharp = await wide();
  await expect
    .poll(wide, "The picture keeps its full sharpness on a device that cannot draw it. See slow in lib/scene.ts.")
    .toBeLessThan(sharp);
  await worldIs(page, "flat");
});

test.describe("a phone with three points for each point of the page", () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  test("the lighthouse is sharp, with its railing and its mast", async ({ page }) => {
    // Under load the world is right to get softer. The question here is what a phone gets that keeps up, so every picture comes in time
    test.setTimeout(90_000);
    await steady(page);
    await page.goto("/");
    await worldIs(page, "drawn");
    // by class: the picture has no words
    const canvas = page.locator(".world canvas");
    await expect
      .poll(() => canvas.evaluate((el: HTMLCanvasElement) => el.width / el.clientWidth), {
        message:
          "The world is drawn with too few points and then stretched, so everything thin is a blur. See `sharp` in components/lighthouse/lantern.ts and lib/sharpness.ts.",
        timeout: 60_000,
      })
      .toBeGreaterThan(1.9);
  });
});

test("Safari draws the world too, although it never says when it is idle", async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "requestIdleCallback");
  });
  await page.goto("/");
  await worldIs(page, "drawn");
});

/** Which part of the world does not arrive, and words that only stand in its code */
for (const { part, words } of [
  { part: "the island", words: '"cottage"' },
  { part: "the rest of the night", words: "Q*5.5" },
]) {
  test(`the plain page takes over when ${part} cannot load`, async ({ page, troubles }) => {
    await loseTheCode(page, words);
    await page.goto("/#skills");
    await worldIs(page, "flat");
    await harbourIs(page, "list");
    troubles.length = 0;
  });

  test(`a visitor who leaves while ${part} is loading finds the world when they come back`, async ({ page }) => {
    const code = await loseTheCode(page, words, true);
    await page.goto("/#projects");
    await expect.poll(code.times, "It was never asked for, so this test saw nothing").toBeGreaterThan(0);
    await page.getByRole("banner").getByRole("link", { name: "Blog", exact: true }).click();
    await expect(page).toHaveURL("/blog");
    code.back();
    await page.getByRole("banner").getByRole("link", { name: "Skills", exact: true }).click();
    await landsOn(page, "skills");
    await worldIs(page, "afloat");
    await harbourIs(page, "sea");
  });
}

test("the plain page takes over when drawing breaks in the middle", async ({ page, troubles }) => {
  await page.goto("/");
  await worldIs(page, "drawn");
  await page.evaluate(() => {
    const no = () => {
      throw new Error("planted by the test");
    };
    Object.assign(WebGL2RenderingContext.prototype, { drawElements: no, drawArrays: no });
  });
  await worldIs(page, "flat");
  expect(troubles.join(), "The page hides its own mistake").toContain("planted by the test");
  troubles.length = 0;
});

test("the plain page takes over when the very first picture cannot be drawn", async ({ page, troubles }) => {
  await page.addInitScript(() => {
    Object.assign(WebGL2RenderingContext.prototype, {
      drawElements: () => {
        throw new Error("planted by the test");
      },
    });
  });
  await page.goto("/");
  await worldIs(page, "flat");
  troubles.length = 0;
});

test("without a 2D canvas for its pictures the world makes way for the plain page", async ({ page, troubles }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    Object.assign(HTMLCanvasElement.prototype, {
      getContext(this: HTMLCanvasElement, kind: string, how?: object): unknown {
        return kind === "2d" ? null : real.call(this, kind, how);
      },
    });
  });
  await page.goto("/");
  await worldIs(page, "flat");
  troubles.length = 0;
});

test("nothing is drawn while the tab is in the background", async ({ page }) => {
  await page.goto("/");
  await worldIs(page, "drawn");
  const hide = (hidden: boolean) =>
    page.evaluate((now) => {
      Object.defineProperty(document, "hidden", { configurable: true, value: now });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  expect(await picturesIn(page, 20)).toBeGreaterThan(0);
  await hide(true);
  expect(
    await picturesIn(page, 20),
    "The world goes on drawing in a hidden tab and empties the battery. See play() in lib/scene.ts.",
  ).toBe(0);
  await hide(false);
  expect(await picturesIn(page, 20)).toBeGreaterThan(0);
});

test("nothing is drawn any more on a page that is gone", async ({ page }) => {
  await page.goto("/#projects");
  await landsOn(page, "projects");
  await worldIs(page, "drawn");
  // While the next page glides in, the browser has taken this one away already, and React stops the world only a moment later
  // by class: a picture behind the page
  await page.locator(".world").evaluate((el) => {
    el.replaceWith(el.cloneNode());
  });
  expect(
    await picturesIn(page, 20),
    "The world goes on without its page, and then reports that it cannot find its island. See show() in lib/scene.ts.",
  ).toBe(0);
});

test("the plain lighthouse stands in when the world gives up", async ({ page }) => {
  await page.goto("/");
  await worldIs(page, "drawn");
  await loseTheChip(page);
  // by class: a picture without words
  await expect(page.locator("#intro canvas")).toHaveCSS("opacity", "1");
});

test("the world comes to rest when a reader does nothing, and wakes with the next scroll", async ({ page }) => {
  test.setTimeout(60_000);
  await page.clock.install();
  await page.goto("/#projects");
  await landsOn(page, "projects");
  await worldIs(page, "afloat");
  await page.getByRole("button", { name: "Stop turning" }).click();
  // The page's own clock runs ahead, picture by picture, so nobody has to wait while the reader does nothing
  await page.clock.runFor(12_000);
  await expect
    .poll(() => picturesIn(page, 10), {
      message:
        "The world draws for ever although nobody does anything, and empties the battery. See quiet in components/lighthouse/lantern.ts.",
      timeout: 25_000,
    })
    .toBe(0);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => picturesIn(page, 10)).toBeGreaterThan(0);
});

/**
 * Chooses the project with the film on the sail. When a press does not get through at once, the browser of the tests brings
 * the button to the lower edge by itself. There the boat is still far from the sail, so the page goes back to the projects.
 */
async function chooseStudio(page: Page) {
  const studio = page
    .getByRole("group", { name: "My three best projects" })
    .getByRole("button", { name: "AI Video Studio" });
  await studio.click();
  await jumpTo(page, "#projects");
}

test("the film on the sail plays while the boat is near, and stops when it sails on", async ({ page }) => {
  // The sail is part of the picture. Its film is the only one that is not on the page itself.
  await page.addInitScript(() => {
    const { play, pause } = HTMLMediaElement.prototype,
      note = (sail: string) => {
        document.documentElement.dataset.sail = sail;
      };
    Object.assign(HTMLMediaElement.prototype, {
      play(this: HTMLMediaElement) {
        if (!this.isConnected) note("plays");
        return play.call(this);
      },
      pause(this: HTMLMediaElement) {
        if (!this.isConnected) note("stands");
        pause.call(this);
      },
    });
  });
  await page.goto("/#projects");
  await landsOn(page, "projects");
  await worldIs(page, "afloat");
  const root = page.locator("html"); // by class: the picture has no words
  await chooseStudio(page);
  await expect(root).toHaveAttribute("data-sail", "plays", { timeout: 15_000 });
  await jumpTo(page, "#contact");
  await expect(root).toHaveAttribute("data-sail", "stands", { timeout: 15_000 });
  await jumpTo(page, "#projects");
  await expect(root).toHaveAttribute("data-sail", "plays", { timeout: 15_000 });
  // Leaving the page gives the film back as well
  await page.getByRole("banner").getByRole("link", { name: "Blog", exact: true }).click();
  await expect(root).toHaveAttribute("data-sail", "stands");
});

/** A browser that lets no film start without a press. Gives back the mark that one has tried. */
async function refuseFilms(page: Page) {
  await page.addInitScript(() => {
    Object.assign(HTMLMediaElement.prototype, {
      play: () => {
        document.documentElement.dataset.refused = "";
        return Promise.reject(new DOMException("not without a press", "NotAllowedError"));
      },
    });
  });
  return page.locator("html[data-refused]"); // by class: only a mark of this test
}
test("a browser that refuses to start the film on the sail still shows the world", async ({ page }) => {
  const refused = await refuseFilms(page);
  await page.goto("/#projects");
  await landsOn(page, "projects");
  await chooseStudio(page);
  await expect(refused).toHaveCount(1, { timeout: 15_000 });
  await worldIs(page, "afloat");
});
test("a browser that refuses to start the film of the studio still shows its picture", async ({ page }) => {
  const refused = await refuseFilms(page);
  await page.goto("/projects/ai-video-studio#film");
  await expect(refused).toHaveCount(1);
  await expect(page.getByRole("region", { name: "How the studio makes a film" }).locator("video")).toHaveAttribute(
    "poster",
    /./,
  );
});

test("the film of the studio plays at the end of its story, and stops on the way back", async ({ page }) => {
  await page.goto("/projects/ai-video-studio");
  const story = page.getByRole("region", { name: "How the studio makes a film" }),
    film = story.locator("video"),
    plays = () => film.evaluate((el: HTMLVideoElement) => !el.paused);
  const to = async (share: number) =>
    scrollToY(
      page,
      await story.evaluate(
        (el, part) => el.getBoundingClientRect().top + window.scrollY + (el.clientHeight - window.innerHeight) * part,
        share,
      ),
    );
  await to(0.3);
  expect(await plays()).toBe(false);
  await to(0.95);
  await expect.poll(plays).toBe(true);
  await to(0.3);
  await expect.poll(plays, "The film goes on although nobody can see it").toBe(false);
});

test.describe("on a small laptop", () => {
  test.use({ viewport: { width: 1100, height: 760 } });
  test("the resume opens over the world, which goes on behind it", async ({ page }) => {
    await page.goto("/");
    await worldIs(page, "drawn");
    await page.getByRole("banner").getByRole("link", { name: "Resume", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Resume" })).toBeVisible();
    expect(await picturesIn(page, 20)).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Close resume" }).click();
    await expect(page.getByRole("dialog", { name: "Resume" })).toBeHidden();
  });
});
