import { readdirSync } from "node:fs";
import { expect, test as plain, type Page } from "@playwright/test";

const slugs = (kind: string) => readdirSync(`content/${kind}`).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3)).sort();
export const PROJECTS = slugs("projects").map((s) => `/projects/${s}`);
export const POSTS = slugs("blog").map((s) => `/blog/${s}`);
export const PAGES = ["/", "/blog", ...PROJECTS, ...POSTS];
export const MENU = [["About", "about"], ["Projects", "projects"], ["Skills", "skills"], ["Architecture", "graph"], ["Contact", "contact"]] as const;

export interface Visitor {
  /** A weak device gets the flat lighthouse and the harbour as a list, a strong one gets the 3D scenes. See lib/light.ts */
  device: "weak" | "strong";
  /** The trip starts by itself after 7 quiet seconds. Only a test about that wants it. */
  offerTrip: boolean;
}

/**
 * Every test uses this one. It fails a test when the page reports an error or misses a file, whatever
 * else the test was about, and it gives every machine the same visitor.
 */
export const test = plain.extend<Visitor & { troubles: string[] }>({
  device: ["weak", { option: true }],
  offerTrip: [false, { option: true }],
  troubles: [async ({ page, device, offerTrip }, run) => {
    const troubles: string[] = [];
    page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") troubles.push(`The console says: ${m.text()}`); });
    page.on("pageerror", (e) => troubles.push(`Uncaught error: ${e.message}`));
    page.on("response", (r) => { if (r.status() >= 400) troubles.push(`Missing file (${r.status()}): ${r.url()}`); });
    await page.addInitScript(({ memory, quiet }) => {
      Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
      Object.defineProperty(navigator, "deviceMemory", { value: memory });
      if (quiet) sessionStorage.setItem("trip-offered", "1");
    }, { memory: device === "weak" ? 2 : 8, quiet: !offerTrip });
    await run(troubles);
    expect(troubles, "The page reported problems. A visitor may see something broken. Open the page and read the console.").toEqual([]);
  }, { auto: true }],
});
export { expect };

/** Waits until a section has been at the top of the screen, below the menu, for a whole second */
export async function landsOn(page: Page, id: string) {
  await expect(page, `The address should name the section, so a copied link opens at #${id}`).toHaveURL(new RegExp(`/#${id}$`));
  const stays = page.waitForFunction(async (name) => {
    for (const began = performance.now(); performance.now() - began < 1000;) {
      const el = document.getElementById(name), end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const off = el ? el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).scrollMarginTop) : Infinity;
      // The last section cannot reach the top when the page ends first
      if (Math.abs(off) > 5 && !(end && off > 0)) return false;
      await new Promise(requestAnimationFrame);
    }
    return true;
  }, id, { timeout: 12_000 });
  await stays.catch(async () => {
    const top = await page.evaluate((name) => document.getElementById(name)?.getBoundingClientRect().top, id);
    throw new Error(`The link to #${id} does not stay on its section: its top is at ${top} px, and should be just below the menu. Parts above it load late and push it away; see settleOn() in lib/journey.ts.`);
  });
}

/** Puts a part of the page on screen at once, without the smooth scroll */
export const jumpTo = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "start" }));

/**
 * Lets the page's own clock run fast until something is true, for parts that play for a long time.
 * Call page.clock.install() before opening the page. Steps are short, so nothing on the way is missed.
 */
export async function playUntil(page: Page, seconds: number, seen: () => Promise<boolean>, complaint: string) {
  for (let ms = 0; ms < seconds * 1000; ms += 200) {
    if (await seen()) return;
    await page.clock.runFor(200);
  }
  if (!(await seen())) throw new Error(`${complaint} Waited ${seconds} seconds on the page's clock.`);
}
