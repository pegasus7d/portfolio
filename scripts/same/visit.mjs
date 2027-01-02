import { chromium } from "@playwright/test";
import { readPage } from "./read.mjs";

/** Every setting a visitor may come with. The first one is the usual one. `sea` is a strong device with the 3D world. */
export const SETTINGS = [
  { name: "computer", size: [1300, 900] },
  { name: "phone", size: [390, 844], phone: true },
  { name: "small phone", size: [320, 640], phone: true },
  { name: "phone on its side", size: [844, 390], phone: true },
  { name: "tablet", size: [768, 1024] },
  { name: "small laptop", size: [1024, 600] },
  { name: "very low window", size: [1300, 480] },
  { name: "more contrast", size: [1300, 900], media: { contrast: "more" } },
  { name: "colours of the device", size: [1300, 900], media: { forcedColors: "active" } },
  { name: "print", size: [1300, 900], media: { media: "print" } },
  { name: "sea", size: [1300, 900], sea: true },
  { name: "sea on a phone", size: [390, 844], sea: true, phone: true },
];
const CHAPTERS = ["#about", "#projects", "#skills", "#graph", "#contact"];
/** What the engines of the 3D world write on every frame */
const WRITTEN = ["transform", "opacity", "translate", "background-image", "stroke-dashoffset", "d"].concat(
  ["left", "top", "right", "bottom"],
  ["inset-block-start", "inset-block-end", "inset-inline-start", "inset-inline-end"],
);
/** These follow another one, which is told already */
const FOLLOWS =
  /^(-webkit-text-.*|border-.*-color|(caret|column-rule|outline)-color|text-(decoration|emphasis).*|(block|inline)-size|(perspective|transform)-origin|.*-(inline|block)(-start|-end)?(-.*)?)$/;

export const openBrowser = () =>
  chromium.launch({
    args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])],
  });

async function come(browser, address, { size: [width, height], phone = false, sea = false, media = {} }, change) {
  const context = await browser.newContext({
      viewport: { width, height },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: sea ? "no-preference" : "reduce",
    }),
    page = await context.newPage();
  await page.addInitScript(
    (memory) => {
      Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
      Object.defineProperty(navigator, "deviceMemory", { value: memory });
    },
    sea ? 8 : 2,
  );
  if (!sea) await page.clock.install({ time: 0 });
  const answer = await page.goto(address, { waitUntil: "load" });
  // A page that was refused has not arrived, and two refused pages look the same
  if (!answer?.ok() && !address.endsWith("/nothing-here"))
    throw new Error(`${address} answered ${answer?.status()}, so nothing was compared`);
  await page.emulateMedia(media);
  if (change) await page.addStyleTag({ content: change });
  return page;
}

/** The plain page: its clock is stopped, so both sides stand at the same moment */
async function readStill(page) {
  await page.clock.pauseAt(30_000);
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (const fold of document.querySelectorAll("details")) fold.open = true;
  });
  // What loads late arrives in real time, and what waits runs on the clock of the page
  for (let i = 0; i < 4; i++) {
    await new Promise((done) => setTimeout(done, 120));
    await page.clock.runFor(300);
  }
  return { "": await page.evaluate(readPage, []) };
}

/** The 3D world, chapter by chapter */
async function readAtSea(page) {
  const world = (modes) =>
    page.locator(modes.map((m) => `.world[data-world="${m}"]`).join()).waitFor({ state: "attached", timeout: 30_000 });
  await world(["ready", "afloat"]);
  const all = {};
  for (const chapter of CHAPTERS) {
    await page.locator(chapter).evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    // The ships are built when somebody comes near them
    if (chapter === "#skills") await world(["afloat"]);
    await new Promise((done) => setTimeout(done, 2500));
    all[chapter] = await page.evaluate(readPage, WRITTEN);
    await page.evaluate((chapter) => {
      (window.chapters ??= {})[chapter] = window.seen;
    }, chapter);
  }
  return all;
}

const textsOf = (page, chapter, keys) =>
  page.evaluate(
    ([chapter, keys]) => {
      const { names, texts } = window.chapters?.[chapter] ?? window.seen;
      return { names, texts: keys.map((k) => texts[k]) };
    },
    [chapter, keys],
  );

/** One page in one setting, on both sides. Gives back how many things were compared, and each difference as [thing, what, before, after] */
async function once(browser, [before, after], way, setting, change) {
  const pages = await Promise.all([come(browser, before + way, setting), come(browser, after + way, setting, change)]);
  const [a, b] = await Promise.all(pages.map(setting.sea ? readAtSea : readStill));
  const found = [];
  let things = 0;
  for (const chapter of Object.keys(a)) {
    const keys = [...new Set([...Object.keys(a[chapter]), ...Object.keys(b[chapter])])],
      odd = keys.filter((k) => a[chapter][k] !== b[chapter][k]);
    things += keys.length;
    if (!odd.length) continue;
    const [x, y] = await Promise.all(pages.map((page) => textsOf(page, chapter, odd)));
    odd.forEach((key, i) => {
      const thing = `${chapter} ${key}`.trim(),
        was = x.texts[i],
        is = y.texts[i];
      if (!was || !is) found.push([thing, was ? "is gone" : "is new", "", ""]);
      else if (key.startsWith("the words ")) found.push([thing, "stands at", was[0], is[0]]);
      else
        x.names.forEach((name, n) => {
          if (was[n] !== is[n] && !FOLLOWS.test(name)) found.push([thing, name, was[n], is[n]]);
        });
    });
  }
  await Promise.all(pages.map((page) => page.context().close()));
  return { things, found };
}

/** A busy computer draws late now and then. A difference counts when it is there three times, and it is never left out without a word. */
export async function compare(...args) {
  const first = await once(...args);
  let { found } = first;
  const seen = found.length;
  for (let i = 0; i < 2 && found.length; i++) {
    const again = new Set((await once(...args)).found.map(([thing, what]) => `${thing} ${what}`));
    found = found.filter(([thing, what]) => again.has(`${thing} ${what}`));
  }
  return { things: first.things, found, passing: seen - found.length };
}
