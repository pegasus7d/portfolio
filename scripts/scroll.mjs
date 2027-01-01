/**
 * Looks at the home page at every point of the scroll, and takes a picture of each stop. It reports words that are hard
 * to read on what is really behind them, words over each other, cut off words, words, logos and buttons under the bar or
 * the menu where the page stops by itself, parts that belong together but are never whole on the screen at the same time,
 * and how long the longest stretch without any words is.
 *
 * bun run scroll <address> <folder>                            the usual sizes
 * bun run scroll <address> <folder> 390x844t 1300x860 ...     t is a touch screen. Two sizes at a time.
 *
 * ONLY=land   only the places where links, the Next button and the trip stop
 * ONLY=walk   only the way, in jumps of a third of a screen
 * ONLY=hand   the way as people go: a real wheel, or a real finger on a touch screen, down and up again
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { apart, look, lookAtParts, prepare, steady } from "./scroll/look.mjs";

const USUAL = ["390x844t", "320x640t", "844x390t", "768x1024t", "1024x768t", "1024x600", "1300x860", "1920x1080"];
const [base, out, ...asked] = process.argv.slice(2),
  sizes = asked.length ? asked : USUAL,
  only = process.env.ONLY;
if (!base || !out) {
  console.error("Give an address, a folder for the pictures, and if you like sizes such as 390x844t");
  process.exit(1);
}
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])],
});

/** The page without its world is another page, with its own simple rows */
async function world(page) {
  const mode = await page
    .waitForFunction(
      () => {
        const mode = document.querySelector(".world")?.dataset.world ?? "none";
        return ["afloat", "flat", "none"].includes(mode) && mode;
      },
      null,
      { timeout: 30_000 },
    )
    .then((h) => h.jsonValue());
  return mode === "afloat" ? "" : " (the plain page, without the 3D world)";
}

async function visit(size) {
  const [, w, h, touch] = size.match(/(\d+)x(\d+)(t?)/),
    wide = Number(w),
    high = Number(h),
    found = new Map(),
    pairs = [],
    context = await browser.newContext({
      viewport: { width: wide, height: high },
      hasTouch: Boolean(touch),
      isMobile: Boolean(touch),
    });
  const page = await context.newPage();
  page.on("console", (m) => {
    if (m.type() === "error") console.warn(`${size}: the page says ${m.text().slice(0, 300)}`);
  });
  await page.addInitScript(() => sessionStorage.setItem("trip-offered", "1"));
  await steady(page);
  await page.goto(base);
  await page.waitForSelector("#skills");
  await page.waitForTimeout(2500);
  await prepare(page);
  const note = (wrong, name) => {
    for (const [what, id, text, value] of wrong) {
      const key = `${what} | ${id} | ${text}`,
        now = found.get(key);
      if (!now || value < now.value) found.set(key, { value, at: name });
    }
  };
  const see = async (name, options) => {
    await page.screenshot({ path: `${out}/${size}-${name}.jpg`, type: "jpeg", quality: 72 });
    const { wrong, words } = await look(page, options);
    note([...wrong, ...(await lookAtParts(page, pairs, name, options))], name);
    return words;
  };
  const step = Math.round(high / 3);
  let dry = 0,
    longest = 0;
  const measure = async () =>
    page.evaluate(() => ({
      y: scrollY,
      total: document.documentElement.scrollHeight - innerHeight,
      start: document.querySelector("#about").getBoundingClientRect().top + scrollY - innerHeight,
    }));

  if (!only || only === "walk") {
    const { total, start } = await measure();
    for (let y = 0, n = 0; y < total + step; y += step, n++) {
      await page.evaluate((to) => scrollTo(0, to), Math.min(y, total));
      await page.waitForTimeout(y < start + high ? 700 : 350);
      const words = await see(String(n).padStart(2, "0"));
      dry = words || y < start ? 0 : dry + step;
      longest = Math.max(longest, dry);
    }
  }
  if (only === "hand") {
    const finger = touch ? await context.newCDPSession(page) : null;
    await page.mouse.move(wide - 12, high / 2);
    for (const [way, sign] of [
      ["down", 1],
      ["up", -1],
    ])
      for (let n = 0; n < 200; n++) {
        const before = (await measure()).y;
        if (finger)
          await finger.send("Input.synthesizeScrollGesture", {
            x: wide - 12,
            y: Math.round(high / 2),
            yDistance: -sign * step * 1.5,
            gestureSourceType: "touch",
            speed: 2400,
            preventFling: true,
          });
        else
          for (let turn = 0; turn < 4; turn++) {
            await page.mouse.wheel(0, (sign * step * 1.5) / 4);
            await page.waitForTimeout(16);
          }
        await page.waitForTimeout(250);
        if (Math.abs((await measure()).y - before) < 2) break;
        await see(`${way}-${String(n).padStart(2, "0")}`);
      }
  }
  if (!only || only === "land")
    for (const id of ["about", "projects", "skills", "graph", "contact"]) {
      const go = () => page.evaluate((to) => document.getElementById(to)?.scrollIntoView(), id);
      await go();
      await world(page);
      await page.waitForTimeout(id === "skills" ? 4500 : 1800);
      await go();
      await page.waitForTimeout(700);
      await see(`at-${id}`, { rest: true });
      // The second stop of the trip, where the card does not fit on the first screen. See toCard() in trip.ts
      const further = await page.evaluate((to) => {
        const card = document.querySelector(`#${to} [data-rest]`),
          r = card?.getBoundingClientRect(),
          before = card?.previousElementSibling;
        return r && r.bottom > innerHeight - 80
          ? r.top - (before?.role === "group" ? before.clientHeight + 16 : 0) - 80
          : 0;
      }, id);
      if (further > 4) {
        await page.evaluate((y) => scrollBy(0, y), further);
        await page.waitForTimeout(700);
        await see(`at-${id}-card`);
      }
    }
  // Only the places where the page stops can show whether two parts are ever whole together
  if (only !== "hand" && only !== "walk") note(apart(pairs), "-");
  const plain = await world(page);
  await context.close();
  writeFileSync(`${out}/${size}.json`, JSON.stringify(Object.fromEntries(found), null, 1));
  console.warn(
    `${size}${plain}: ${found.size} things to look at${longest ? `, longest stretch without words ${(longest / high).toFixed(1)} screens` : ""}`,
  );
  for (const [key, { value, at }] of [...found].sort()) console.warn(`  ${at.padEnd(12)} ${key} ${value}`);
}

await Promise.all(
  [0, 1].map(async () => {
    for (let size = sizes.shift(); size; size = sizes.shift()) await visit(size);
  }),
);
await browser.close();
