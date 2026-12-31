/**
 * Looks at the home page at every point of the scroll, and takes a picture of each stop. It reports words that are hard
 * to read on what is really behind them, words over each other, cut off words, words under the bar or the menu where the
 * page stops by itself, and how long the longest stretch without any words is.
 *
 * bun run scroll <address> <folder> 390x844t 1300x860 ...     t is a touch screen. Two sizes at a time.
 * ONLY=land looks only at the places where links and the Next button stop, ONLY=walk only at the way.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { look, prepare, steady } from "./scroll/look.mjs";

const [base, out, ...sizes] = process.argv.slice(2), only = process.env.ONLY;
if (!sizes.length) { console.error("Give an address, a folder for the pictures, and sizes like 390x844t"); process.exit(1); }
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])] });

/** On a very busy computer the 3D world is too slow and gives up, as it should. Then there is nothing here to look at. */
const GAVE_UP = "the 3D world gave up, because this computer is busy";
async function world(page, mode) {
  await page.waitForSelector(`.world:is(${mode}, [data-world="flat"])`, { state: "attached", timeout: 30_000 });
  if (await page.locator('[data-world="flat"]').count()) throw new Error(GAVE_UP);
}

async function visit(size) {
  const [, w, h, touch] = size.match(/(\d+)x(\d+)(t?)/), high = Number(h), found = new Map(), context = await browser.newContext({ viewport: { width: Number(w), height: high }, hasTouch: Boolean(touch), isMobile: Boolean(touch) });
  const page = await context.newPage();
  await page.addInitScript(() => sessionStorage.setItem("trip-offered", "1"));
  await steady(page);
  await page.goto(base);
  await world(page, '[data-world="ready"], [data-world="afloat"]');
  await prepare(page);
  const see = async (name, options) => {
    await page.screenshot({ path: `${out}/${size}-${name}.jpg`, type: "jpeg", quality: 72 });
    const { wrong, words } = await look(page, options);
    for (const [what, id, text, value] of wrong) { const key = `${what} | ${id} | ${text}`, now = found.get(key); if (!now || value < now.value) found.set(key, { value, at: name }); }
    return words;
  };
  let dry = 0, longest = 0;
  if (only !== "land") {
    const { total, start } = await page.evaluate(() => ({ total: document.documentElement.scrollHeight - innerHeight, start: document.querySelector("#about").getBoundingClientRect().top + scrollY - innerHeight }));
    const step = Math.round(high / 3);
    for (let y = 0, n = 0; y < total + step; y += step, n++) {
      await page.evaluate((to) => scrollTo(0, to), Math.min(y, total));
      await page.waitForTimeout(y < start + high ? 700 : 350);
      const words = await see(String(n).padStart(2, "0"));
      dry = words || y < start ? 0 : dry + step;
      longest = Math.max(longest, dry);
    }
  }
  if (only !== "walk") for (const id of ["about", "projects", "skills", "graph", "contact"]) {
    await page.evaluate((to) => document.getElementById(to)?.scrollIntoView(), id);
    await world(page, '[data-world="afloat"]');
    await page.waitForTimeout(id === "skills" ? 5000 : 2200);
    await page.evaluate((to) => document.getElementById(to)?.scrollIntoView(), id);
    await page.waitForTimeout(700);
    await see(`at-${id}`, { rest: true });
  }
  await world(page, '[data-world="afloat"]');
  await context.close();
  writeFileSync(`${out}/${size}.json`, JSON.stringify(Object.fromEntries(found), null, 1));
  console.warn(`${size}: ${found.size} things to look at, longest stretch without words ${(longest / high).toFixed(1)} screens`);
  for (const [key, { value, at }] of [...found].sort()) console.warn(`  ${at.padEnd(12)} ${key} ${value}`);
}

await Promise.all([0, 1].map(async () => { for (let size = sizes.shift(); size; size = sizes.shift()) {
  for (let again = 0; again < 3; again++) try { await visit(size); break; } catch (error) {
    if (error.message !== GAVE_UP) throw error;
    console.warn(`${size}: ${GAVE_UP}. ${again < 2 ? "Trying again." : "Not measured. Run it again when less is going on."}`);
    if (again === 2) process.exitCode = 1;
  }
} }));
await browser.close();
