import type { Locator, Page, Request } from "@playwright/test";
import { EMAIL } from "@/lib/address";
import { bringUp, expect, PAGES, POSTS, readDown, test } from "./site";

/** What a page has asked for and not got yet, by name. A film is left out: it goes on arriving while it plays. */
function stillComing(page: Page) {
  const open = new Set<Request>();
  let last = Date.now();
  page.on("request", (file) => {
    if (file.resourceType() !== "media") {
      open.add(file);
      last = Date.now();
    }
  });
  page.on("requestfinished", (file) => open.delete(file));
  page.on("requestfailed", (file) => open.delete(file));
  // One late part can ask for the next one
  return () =>
    [...open]
      .map((file) => file.url())
      .concat(Date.now() - last < 500 ? ["the page asked for something a moment ago"] : []);
}

for (const path of PAGES) {
  test(`${path} loads whole, with no error and no missing file`, async ({ page }) => {
    const files = stillComing(page);
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await readDown(page);
    const broken = () =>
      page
        .locator("img")
        .evaluateAll((all) =>
          all.flatMap((i) =>
            i instanceof HTMLImageElement && i.checkVisibility() && !(i.complete && i.naturalWidth) ? [i.src] : [],
          ),
        );
    await expect.poll(broken, "These pictures never arrived").toEqual([]);
    await expect.poll(files, "These files never arrived").toEqual([]);
  });
}

test.describe("as it was built, before any code runs", () => {
  test.use({ javaScriptEnabled: false });
  test("every page tells the browser the order of the layers before its first style", async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(path);
      const first = await page.evaluate(() => {
        const rules = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]),
          one = rules.find((rule) => rule instanceof CSSLayerStatementRule || rule instanceof CSSLayerBlockRule);
        return one instanceof CSSLayerStatementRule
          ? one.nameList.join(", ")
          : `the styles of ${one?.name ?? "nobody"}`;
      });
      expect(first, `${path} would lose its spaces, colours and sizes. See app/layers.css.`).toBe(
        "base, stageshow, parts",
      );
    }
  });
});

test("every link to a page or a section of this site leads somewhere", async ({ page, request }) => {
  const links = new Map<string, string>();
  for (const path of PAGES) {
    await page.goto(path);
    for (const href of await page
      .locator("a[href^='/']")
      .evaluateAll((all) => all.map((a) => a.getAttribute("href") ?? "")))
      links.set(href, path);
  }
  expect(links.size).toBeGreaterThan(PAGES.length);
  const lost: string[] = [],
    pages = new Map<string, string>();
  for (const [href, from] of links) {
    const [path = "", id] = href.split("#");
    if (!pages.has(path)) {
      const answer = await request.get(path);
      pages.set(path, answer.ok() ? await answer.text() : "");
    }
    const text = pages.get(path);
    if (!text || (id && !text.includes(`id="${id}"`))) lost.push(`${href}, linked from ${from}`);
  }
  expect(lost, "These links lead nowhere").toEqual([]);
});

test.describe("a page that does not exist", () => {
  for (const path of ["/projects/no-such-project", "/blog/no-such-post"]) {
    test(`${path} is answered with a 404, not with an empty page`, async ({ request }) => {
      // The server remembers its answer, so each time it is asked for something new
      const answer = await request.get(`${path}-${Date.now()}`);
      expect(answer.status()).toBe(404);
      expect(await answer.text()).toContain("Back to home");
    });
  }

  test("says so, and shows the way back", async ({ page, troubles }) => {
    const answer = await page.goto("/no-such-page");
    expect(answer?.status()).toBe(404);
    await expect(page.locator("main a[href='/']").first()).toBeVisible();
    // The one page where a 404 is right
    expect(troubles.splice(0).every((t) => t.includes("404"))).toBe(true);
  });
});

test("every page is shared under its own title, words and address", async ({ page }) => {
  const titles = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    const says = await page.locator("head").evaluate((head) => {
      const of = (name: string) =>
        head.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.getAttribute("content") ?? "";
      return {
        title: document.title,
        words: of("description"),
        og: [of("og:title"), of("og:description")],
        twitter: [of("twitter:title"), of("twitter:description")],
        address: of("og:url"),
        pictures: [of("og:image"), of("twitter:image")],
        card: of("twitter:card"),
        site: of("og:site_name"),
      };
    });
    const own = [says.title, says.words];
    expect(says.og, `${path} is shared as another page. See shared() in lib/site.ts.`).toEqual(own);
    expect(says.twitter, `${path} is shared as another page on X. See shared() in lib/site.ts.`).toEqual(own);
    expect(new URL(says.address).pathname, `${path} is shared with the address of another page`).toBe(path);
    for (const picture of says.pictures)
      expect(picture, `${path} is shared without a picture`).toContain("/opengraph-image");
    expect([says.card, says.site]).toEqual(["summary_large_image", "Debayan Biswas"]);
    titles.add(says.title);
  }
  expect(titles.size, "Two pages have the same title").toBe(PAGES.length);
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });
  for (const path of ["/", ...POSTS]) {
    test(`${path} can be read from beginning to end`, async ({ request, page }) => {
      await page.goto(path);
      const words =
        path === "/"
          ? ["Where have I worked?", "What have I built?", "What if things go wrong?", "Shall we talk?", EMAIL]
          : ["Read the technical version"];
      for (const text of words)
        await expect(
          page.locator("main").getByText(text).first(),
          `"${text}" is on the page but waits for a script. Something above it loads late: a loading.tsx, or next/dynamic in a page.`,
        ).toBeVisible();
      // What the server hides until a script shows it
      expect(await (await request.get(path)).text()).not.toMatch(/<div hidden="" id="S:/);
    });
  }
});

test.describe("on a device with its own colours", () => {
  test.use({ contextOptions: { forcedColors: "active", reducedMotion: "reduce" } });
  test("the chosen button looks different, and the white logo has something behind it", async ({ page }) => {
    await page.goto("/");
    const look = (part: Locator, what: "color" | "backgroundColor") =>
      part.evaluate((e, name) => getComputedStyle(e)[name], what);
    for (const group of ["What are you hiring for?", "My three best projects", "Pick a system"]) {
      const buttons = page.getByRole("group", { name: group });
      await bringUp(buttons);
      // The words, not the background: behind words the device paints a colour of its own, so a background alone cannot be seen
      const chosen = await look(buttons.locator("button[aria-pressed=true]"), "color"),
        other = await look(buttons.locator("button[aria-pressed=false]").first(), "color");
      expect(
        chosen,
        `In "${group}" the chosen button looks like the others. See forced-colors in app/calm.css.`,
      ).not.toBe(other);
    }
    const port = page
      .getByRole("button", { name: /^Ittiam/ })
      .locator("img")
      .first(); // by class: the logo is a drawing without words
    expect(
      await look(port, "backgroundColor"),
      "The white logo of Ittiam stands on white. See forced-colors in components/play/voyage.css.",
    ).toBe("rgb(245, 160, 74)");
  });
});

for (const [name, width, height] of [
  ["a phone", 390, 844],
  ["a computer", 1366, 768],
] as const)
  for (const percent of [150, 200]) {
    test(`with text at ${percent}% on ${name} the name is whole and the way on can be pressed`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await page.addStyleTag({ content: `html { font-size: ${percent}% !important; }` });
      const title = page.locator("#intro h1");
      const cut = () =>
        title.evaluate((e) => {
          const words = document.createRange();
          words.selectNodeContents(e);
          const { left, right, top } = words.getBoundingClientRect(),
            menu = document.querySelector("header nav")?.getBoundingClientRect().bottom ?? 0;
          return left < 0 || right > window.innerWidth || top < menu - 8;
        });
      await expect
        .poll(cut, "The name is cut off, or lies under the menu. See #intro h1 in components/sections/hero.css.")
        .toBe(false);
      // A trial press fails when something lies over the middle of the link, or when it is off the screen
      await page.locator("#intro").getByRole("link", { name: "View projects" }).click({ trial: true });
      const guide = page.getByRole("complementary", { name: "Your guide through this page" }).getByRole("button");
      const [trip, next] = [await guide.first().boundingBox(), await guide.last().locator("b").boundingBox()];
      expect(
        (next?.x ?? 0) - (trip?.x ?? 0) - (trip?.width ?? 0),
        "The two halves of the guide bar lie on each other. See components/journey/guide.css.",
      ).toBeGreaterThan(0);
      if (width < 1024) await page.getByRole("button", { name: "Open menu" }).click();
      const resume = page
        .locator(width < 1024 ? "#mobile-menu" : "header")
        .getByRole("link", { name: "Resume", exact: true });
      await resume.click({ trial: true });
      const box = await resume.boundingBox();
      expect((box?.x ?? 0) + (box?.width ?? width + 1), "Resume goes past the edge of the screen").toBeLessThanOrEqual(
        width,
      );
    });
  }
