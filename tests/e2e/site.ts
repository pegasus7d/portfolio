import { readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { expect, test as plain } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { noteTroubles } from "@/scripts/troubles.mjs";
import { noteWhatRan } from "./ran";

const slugs = (kind: string) =>
  readdirSync(`content/${kind}`)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.slice(0, -3))
    .sort();
/** The address of every project page */
export const PROJECTS = slugs("projects").map((s) => `/projects/${s}`);
/** The address of every blog post */
export const POSTS = slugs("blog").map((s) => `/blog/${s}`);
/** The address of every page */
export const PAGES = ["/", "/blog", ...PROJECTS, ...POSTS];
/** The links in the menu, each with the section it leads to */
export const MENU = [
  ["About", "about"],
  ["Projects", "projects"],
  ["Skills", "skills"],
  ["Architecture", "graph"],
  ["Contact", "contact"],
] as const;

export interface Visitor {
  /** A weak device gets the flat lighthouse and the harbour as a list, a strong one gets the 3D scenes. See lib/light.ts */
  device: "weak" | "strong";
}

/**
 * Every test uses this one. It fails a test when the page reports an error or misses a file, whatever
 * else the test was about, and it gives every machine the same visitor.
 */
export const test = plain.extend<Visitor & { troubles: string[] }>({
  device: ["weak", { option: true }],
  troubles: [
    async ({ page, device, javaScriptEnabled }, run, { testId, file }) => {
      const troubles: string[] = [];
      noteTroubles(page, troubles);
      // Our server takes five reports a minute from one visitor, and every test is another visitor
      await page.setExtraHTTPHeaders({ "x-forwarded-for": testId });
      await page.addInitScript(
        (memory) => {
          Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
          Object.defineProperty(navigator, "deviceMemory", { value: memory });
        },
        device === "weak" ? 2 : 8,
      );
      // Without scripts no line can run, and the browser refuses to count
      if (javaScriptEnabled) await noteWhatRan(page, `${basename(file, ".ts")}.${testId}`, () => run(troubles));
      else await run(troubles);
      expect(
        troubles,
        "The page reported problems. A visitor may see something broken. Open the page and read the console.",
      ).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** Skips a test about the 3D world on a machine without a graphics chip */
export async function needsChip(page: Page) {
  const chip = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "none";
  });
  test.skip(
    /none|swiftshader|llvmpipe|software|basic render/i.test(chip),
    `This machine has no graphics chip (${chip}), so the site shows its flat picture. The tests in "flat" cover that.`,
  );
}

/** Waits until a section has been at the top of the screen, below the menu, for half a second. A late correction comes after 160 ms */
export async function landsOn(page: Page, id: string, path = "/") {
  await expect(page, `The address should name the section, so a copied link opens at #${id}`).toHaveURL(
    new RegExp(`${path}#${id}$`),
  );
  await expect
    .poll(
      () =>
        page.evaluate(async (name) => {
          const began = performance.now();
          do {
            const el = document.getElementById(name),
              end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
            if (!el) return "it is not on the page";
            const room =
              (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) +
              (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
            const off = Math.round(el.getBoundingClientRect().top - room);
            // The last section cannot reach the top when the page ends first
            if (Math.abs(off) > 5 && !(end && off > 0)) return `${off} px away from its place below the menu`;
            await new Promise(requestAnimationFrame);
          } while (performance.now() - began < 500);
          return "in place";
        }, id),
      {
        message: `The link to #${id} does not stay on its section. Parts above it load late and push it away; see settleOn() in lib/journey.ts. On a project page GSAP may have ended the glide, see lib/gsap.ts.`,
        intervals: [100],
      },
    )
    .toBe("in place");
}

/** The most pixels a part is away from this height of the screen during half a second */
async function strays(part: Locator, top: number) {
  let worst = 0;
  for (const began = Date.now(); Date.now() - began < 500;) {
    worst = Math.max(
      worst,
      Math.abs(
        (await part.evaluate(
          (e) =>
            new Promise<number>((say) => {
              requestAnimationFrame(() => {
                say(e.getBoundingClientRect().top);
              });
            }),
        )) - top,
      ),
    );
  }
  return Math.round(worst);
}
/** Waits until a part has stood at this height of the screen for half a second, give or take a few pixels */
export async function staysAt(part: Locator, top: number, near: number) {
  await expect
    .poll(() => strays(part, top), {
      message: "The page does not stand where the reader left it. See followReader() in components/journey/follow.ts.",
      intervals: [100],
    })
    .toBeLessThanOrEqual(near);
}
/** Waits until a part has found its place. A section rises by 24 pixels as it comes in, and its pictures arrive late. */
export async function standsStill(part: Locator) {
  await expect
    .poll(async () => strays(part, await part.evaluate((e) => e.getBoundingClientRect().top)), {
      message: "This part of the page goes on moving.",
      intervals: [0],
    })
    .toBe(0);
}

/** Puts a part of the page on screen at once, without the smooth scroll */
export async function jumpTo(page: Page, selector: string) {
  const part = page.locator(selector).first();
  // While the page arrives, React keeps its last parts hidden for a moment, and a jump to a hidden part does nothing
  await part.waitFor();
  await part.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "start" }));
}

/**
 * Lets the page's own clock run fast until something is true, for parts that play for a long time.
 * Call page.clock.install() before opening the page. Steps are short, so nothing on the way is missed.
 */
export async function playUntil(page: Page, seconds: number, seen: () => Promise<boolean>, complaint: string) {
  for (let ms = 0; ms < seconds * 1000; ms += 200) {
    if (await seen()) return;
    await page.clock.runFor(200);
    // The page's clock runs ahead, but the browser reports a scroll in real time. On a busy computer that comes too
    // late for a short chapter, so tell the page now. The place itself is already right.
    await page.evaluate(() => {
      window.dispatchEvent(new Event("scroll"));
    });
  }
  if (!(await seen())) throw new Error(`${complaint} Waited ${seconds} seconds on the page's clock.`);
}

/** Puts a part that was already found in the middle of the screen at once */
export async function bringUp(part: Locator) {
  await part.waitFor(); // as in jumpTo
  await part.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "center" }));
}
/** How far a part has come up, from 0 to 1: it fades in together with everything around it */
export const solid = (part: Locator) =>
  part.evaluate((el) => {
    let seen = 1;
    for (let e: Element | null = el; e; e = e.parentElement) seen *= Number(getComputedStyle(e).opacity);
    return seen;
  });
/**
 * Gives the window another size, and waits until the page has heard of it. The browser lays the page out first and tells
 * it after that. A test that scrolls in between is taken back, because the page still holds the place from before.
 */
export async function resizeTo(page: Page, width: number, height: number) {
  // First it listens, and only then the size changes. Both at once, and on a busy computer the news came before anyone listened
  const news = await page.evaluateHandle(() => ({
    heard: new Promise<void>((done) => {
      window.addEventListener(
        "resize",
        () => {
          done();
        },
        { once: true },
      );
    }),
  }));
  await page.setViewportSize({ width, height });
  await news.evaluate(({ heard }) => heard);
}
/** Scrolls to a height of the page, in pixels from its top, and lets the page draw it */
export const scrollToY = (page: Page, y: number) =>
  page.evaluate(async (top) => {
    window.scrollTo({ top, behavior: "instant" });
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
  }, y);
/** Reads down the whole page like a visitor, so every part that loads late does load */
export const readDown = (page: Page) =>
  page.evaluate(async () => {
    const frame = () => new Promise(requestAnimationFrame);
    for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight / 2) {
      window.scrollTo({ top: y, behavior: "instant" });
      for (let i = 0; i < 4; i++) await frame();
    }
  });
/** Goes to the top of the page at once */
export const backToTop = (page: Page) => page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

/**
 * The code that holds these words never arrives, as with a bad connection. Gives back the way to let it through again,
 * and how often it was lost. With `late` it waits until you say `back()` or `drop()`, and with a `status` the server answers, but without the code.
 */
export async function loseTheCode(page: Page, words: string, late = false, status = 0) {
  const files = readdirSync(".next/static", { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".js") && readFileSync(join(".next/static", file), "utf8").includes(words))
    .map((file) => basename(file));
  if (!files.length)
    throw new Error(`No built file holds "${words}", so nothing can be lost. Choose other words from that part.`);
  let lost = 0,
    off = false,
    open = () => {};
  /** Asked again after the wait */
  const isBack = () => off;
  const opened = new Promise<void>((done) => {
    open = done;
  });
  await page.route(
    (url) => files.includes(basename(decodeURIComponent(url.pathname))),
    async (route) => {
      if (isBack()) return route.continue();
      lost++;
      if (status) return route.fulfill({ status });
      if (!late) return route.abort();
      await opened;
      return isBack() ? route.continue() : route.abort();
    },
  );
  return {
    back: () => {
      off = true;
      open();
    },
    /** Lets go of what waits, and it is lost */
    drop: () => {
      open();
    },
    times: () => lost,
  };
}

/** Every frame says that it took 40 ms, as on a weak phone. Call it before opening the page. */
export const slowFrames = (page: Page) =>
  page.addInitScript(() => {
    const real = window.requestAnimationFrame.bind(window);
    let now = 0;
    Object.assign(window, {
      requestAnimationFrame: (then: FrameRequestCallback) =>
        real(() => {
          now = Math.max(now + 40, performance.now());
          then(now);
        }),
    });
  });

/** A demo with its "Play it for me" bar */
export const demoOn = (page: Page, which = 0) => page.locator(".gd").nth(which); // by class: only some demos stand in a region with a name

/** A finger on the glass: it goes down, moves and lets go, as on a phone. Playwright itself can only tap. */
export async function finger(page: Page) {
  const glass = await page.context().newCDPSession(page),
    say = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
      glass.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  return {
    down: (x: number, y: number) => say("touchStart", x, y),
    move: (x: number, y: number) => say("touchMove", x, y),
    up: () => say("touchEnd"),
    /** From here this many pixels sideways and down, in small steps, and then it lets go */
    async drag(x: number, y: number, across: number, down: number) {
      await say("touchStart", x, y);
      for (let i = 1; i <= 12; i++) await say("touchMove", x + (across * i) / 12, y + (down * i) / 12);
      await say("touchEnd");
    },
  };
}
