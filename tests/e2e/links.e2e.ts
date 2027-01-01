import type { Locator, Page } from "@playwright/test";
import { countRenders } from "@/scripts/bench/probe.mjs";
import { SYSTEMS } from "@/components/graph/systems";
import { itemAt } from "@/lib/list";
import {
  backToTop,
  bringUp,
  expect,
  jumpTo,
  landsOn,
  MENU,
  playUntil,
  scrollToY,
  standsStill,
  staysAt,
  test,
} from "./site";

declare global {
  interface Window {
    /** How often React made each part again, by its first element and class. Filled by countRenders() */
    renders?: Record<string, number>;
  }
}

for (const [name, id] of MENU) {
  test.describe(`the link to ${name}`, () => {
    test("lands when opened directly", async ({ page }) => {
      await page.goto(`/#${id}`);
      await landsOn(page, id);
    });
    for (const [where, path] of [
      ["the home page", "/"],
      ["the blog", "/blog"],
    ] as const) {
      test(`lands from the menu on ${where}`, async ({ page }) => {
        await page.goto(path);
        await page.locator("header").getByRole("link", { name, exact: true }).click();
        await landsOn(page, id);
      });
    }
  });
}

test.describe("without the glide", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("a section stays in place when a part above it grows late", async ({ page }) => {
    await page.goto("/#skills");
    // Growing before the page has arrived proves nothing: the browser would still correct its course
    await expect
      .poll(() => page.locator("#skills").evaluate((e) => Math.round(e.getBoundingClientRect().top)), {
        intervals: [50],
      })
      .toBe(80);
    await page.locator("#projects").evaluate((above) => {
      // Chrome keeps the page still by itself when something above grows. Safari does not, so this does without.
      document.documentElement.style.overflowAnchor = "none";
      above.style.paddingBottom = "600px";
    });
    await landsOn(page, "skills");
  });
});

test("the buttons in the opening land on their sections", async ({ page }) => {
  for (const [name, id] of [
    ["View projects", "projects"],
    ["Contact", "contact"],
  ] as const) {
    await page.goto("/");
    await page.locator("#intro").getByRole("link", { name, exact: true }).click();
    await landsOn(page, id);
  }
});

/** Every place on the other pages that a link can name */
for (const [path, id] of [
  ["/projects/ai-video-studio", "film"],
  ["/projects/ai-video-studio", "try"],
  ["/projects/cimba", "skills"],
] as const) {
  test(`a direct link lands on #${id} of ${path}`, async ({ page }) => {
    await page.goto(`${path}#${id}`);
    await landsOn(page, id, path);
  });
}

test("a page that is ready during the way to a place does not stop it", async ({ page }) => {
  let arrive = () => {};
  const late = new Promise<void>((done) => {
    arrive = done;
  });
  // The browser says "load" when the last picture is there. This one comes when we want it
  await page.route("**/last-picture", async (route) => {
    await late;
    await route.fulfill({ contentType: "image/svg+xml", body: "<svg xmlns='http://www.w3.org/2000/svg'/>" });
  });
  await page.addInitScript(() => {
    document.addEventListener(
      "DOMContentLoaded",
      () => {
        const last = new Image();
        last.src = "/last-picture";
        last.hidden = true;
        document.body.append(last);
      },
      { once: true },
    );
  });
  await page.goto("/projects/ai-video-studio", { waitUntil: "domcontentloaded" });
  // by class: GSAP has hidden the film of the story, so it is there and listening
  await expect(page.locator(".fs-film")).toHaveCSS("visibility", "hidden");
  // Next writes the address once when it starts, and would take away the #place that is set here
  await expect.poll(() => page.evaluate(() => window.history.state !== null)).toBe(true);
  const ready = page.evaluate(
    () =>
      new Promise<number>((say) => {
        window.addEventListener(
          "load",
          () => {
            say(window.scrollY);
          },
          { once: true },
        );
      }),
  );
  await page.evaluate(async () => {
    window.location.hash = "film";
    while (window.scrollY < 20) await new Promise(requestAnimationFrame);
  });
  arrive();
  const at = await ready,
    end = await page.locator("#film").evaluate((el) => window.scrollY + el.getBoundingClientRect().top);
  expect(at, "The page was ready before or after the way, so this test saw nothing").toBeGreaterThan(0);
  expect(at, "The page was ready before or after the way, so this test saw nothing").toBeLessThan(end - 200);
  await landsOn(page, "film", "/projects/ai-video-studio");
});

test("the way back from a project leads to the harbour, where its ship lies", async ({ page }) => {
  await page.goto("/projects/cimba");
  await page.getByRole("navigation", { name: "Page" }).getByRole("link", { name: "Harbour", exact: true }).click();
  await landsOn(page, "skills");
});

test("the address and the menu follow the reader", async ({ page }) => {
  await page.goto("/");
  for (const [name, id] of MENU.slice(0, 4)) {
    await jumpTo(page, `#${id}`);
    await expect(page).toHaveURL(new RegExp(`/#${id}$`));
    await expect(page.locator("header").getByRole("link", { name, exact: true })).toHaveAttribute(
      "aria-current",
      "location",
    );
  }
  await backToTop(page);
  await expect(page).toHaveURL(/\/$/);
});

test("every section is seen after a jump, also when the page got shorter on the way", async ({ page }) => {
  await page.goto("/");
  for (const id of ["about", "projects", "skills", "graph"]) {
    await jumpTo(page, `#${id}`);
    await expect(
      page.locator(`#${id} h2`).first(),
      `#${id} stays invisible after a jump to it. See lib/entrance.ts.`,
    ).toBeVisible();
    await expect
      .poll(
        () =>
          page
            .locator(`#${id} h2`)
            .first()
            .evaluate((el) => {
              let seen = 1;
              for (let e: Element | null = el; e; e = e.parentElement) seen *= Number(getComputedStyle(e).opacity);
              return seen;
            }),
        `#${id} stays invisible after a jump to it. See lib/entrance.ts.`,
      )
      .toBe(1);
  }
});

test.describe("on a phone, without the glide", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    contextOptions: { reducedMotion: "reduce" },
  });
  test("someone who uses the keyboard always sees where they are", async ({ page }) => {
    await page.goto("/#about");
    await landsOn(page, "about");
    const hidden = new Set<string>();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const lost = await page.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        const el = document.activeElement,
          // by class: this is about what lies over the page, not about what it says
          bar = document.querySelector(".gu")?.getBoundingClientRect(),
          menu = document.querySelector("header nav")?.getBoundingClientRect();
        if (!el || !bar || !menu || !el.closest("main") || el.closest("#intro")) return "";
        const { top, bottom } = el.getBoundingClientRect(),
          middle = (top + bottom) / 2;
        return middle > bar.top || middle < menu.bottom
          ? [el.textContent, el.getAttribute("aria-label"), el.tagName].find(Boolean)?.trim().slice(0, 40)
          : "";
      });
      if (lost) hidden.add(lost);
    }
    expect(
      [...hidden],
      "Someone who uses the keyboard cannot see where they are. See scroll-padding in components/journey/guide.css.",
    ).toEqual([]);
  });
});

test("a link to a section that is gone opens the page at its beginning", async ({ page }) => {
  await page.goto("/#particles");
  await expect(page.getByRole("heading", { level: 1, name: "Debayan Biswas" })).toBeInViewport();
});

test("the light in the menu glides to the next section and stays there", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, "#about");
  const light = page.locator("header li a span"); // by class: a light has no words
  await expect(light).toHaveCSS("transform", "none");
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
  const links = page.locator("header nav"),
    middle = (part: Locator) =>
      part.evaluate((el) => {
        const { left, width } = el.getBoundingClientRect();
        return Math.round(left + width / 2);
      });
  const from = await middle(links.getByRole("link", { name: "About" })),
    to = await middle(links.getByRole("link", { name: "Skills" }));
  await jumpTo(page, "#skills");
  await expect(links.getByRole("link", { name: "Skills" })).toHaveAttribute("aria-current", "location");
  await page.clock.runFor(120);
  const at = await middle(light);
  expect(at).toBeGreaterThan(from);
  expect(at).toBeLessThan(to);
  await page.clock.runFor(1500);
  expect(Math.abs((await middle(light)) - to)).toBeLessThanOrEqual(1);
});

test("the film page tidies up its story when the reader leaves, and tells it again after Back", async ({ page }) => {
  await page.goto("/projects/ai-video-studio");
  const second = page.getByRole("region", { name: "How the studio makes a film" }).locator(".fs-scene").nth(1); // by class: hidden until its turn, so it has no role yet
  await expect(second).toHaveCSS("visibility", "hidden");
  const old = await second.evaluateHandle((el: HTMLElement) => el);
  await page.locator("header").getByRole("link", { name: "Blog", exact: true }).click();
  await page.waitForURL("**/blog");
  await expect
    .poll(
      () => old.evaluate((el) => el.style.visibility),
      "GSAP still holds the scene of a page that is gone, and works on it with every scroll. See whenMotionAllowed() in lib/gsap.ts.",
    )
    .toBe("");
  await page.goBack();
  await expect(second).toHaveCSS("visibility", "hidden");
});

/** How far the line above the menu has grown, and where the boat on the guide's line is: both from 0 to 1 */
const howFar = (page: Page) =>
  page.evaluate(() => {
    // by class: both are only drawn, and the same is said in words beside them
    const line = document.querySelector(".menu-progress > div"),
      boat = document.querySelector(".gu-boat"),
      way = boat?.parentElement?.getBoundingClientRect();
    if (!line?.parentElement || !boat || !way) return null;
    return {
      line: line.getBoundingClientRect().width / line.parentElement.clientWidth,
      boat: (boat.getBoundingClientRect().left - way.left) / way.width,
      page: window.scrollY / (document.documentElement.scrollHeight - window.innerHeight),
    };
  });
test("the line above the menu and the boat show how far the reader is", async ({ page }) => {
  await page.goto("/");
  const start = await howFar(page);
  expect(start?.line).toBe(0);
  expect(start?.boat).toBeLessThan(0.05);
  await jumpTo(page, "#skills");
  await expect
    .poll(async () => {
      const now = await howFar(page);
      // Skills is the fourth of six chapters, so the boat is between the fourth and the fifth of six places
      return now && Math.abs(now.line - now.page) < 0.01 && now.boat >= 0.6 && now.boat < 0.8;
    }, "The line or the boat does not follow the reader. See useHomeJourney() in Navbar.tsx and useScroll() in Guide.tsx.")
    .toBe(true);
  await jumpTo(page, "footer");
  await scrollToY(page, await page.evaluate(() => document.documentElement.scrollHeight));
  await expect.poll(async () => (await howFar(page))?.line).toBeGreaterThan(0.99);
  await expect.poll(async () => (await howFar(page))?.boat).toBeCloseTo(1, 2);
});

test("React rests while the reader scrolls inside a chapter", async ({ page }) => {
  await page.addInitScript(countRenders);
  await page.goto("/");
  await jumpTo(page, "#about");
  await expect(page.locator("header nav").getByRole("link", { name: "About" })).toHaveAttribute(
    "aria-current",
    "location",
  );
  const made = () =>
      page.evaluate(() => (window.renders?.["header.pointer-events-none"] ?? 0) + (window.renders?.["aside.gu"] ?? 0)),
    place = () => page.evaluate(() => window.scrollY);
  const [before, from] = [await made(), await place()];
  for (let step = 1; step <= 30; step++) await scrollToY(page, from + step * 4);
  expect(await place()).toBeGreaterThan(from + 100);
  expect(
    (await made()) - before,
    "In 30 steps of a scroll the menu and the guide were made again this often. It happens on every step, also on the slowest phone. Write what moves for the styles, as in Navbar.tsx and Guide.tsx.",
  ).toBeLessThanOrEqual(2);
});

test.describe("the menu on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("closes with a tap beside it, and after a link was picked", async ({ page }) => {
    await page.goto("/blog");
    const menu = page.locator("#mobile-menu"),
      open = page.getByRole("button", { name: "Open menu" });
    await open.click();
    await expect(menu).toBeVisible();
    await page.mouse.click(200, 800);
    await expect(menu).toBeHidden();
    await open.click();
    await menu.getByRole("link", { name: "Skills" }).click();
    await landsOn(page, "skills");
    await expect(menu).toBeHidden();
  });
  test("comes back when it is opened again on its way out, and Escape closes it", async ({ page }) => {
    await page.clock.install();
    await page.goto("/blog");
    const menu = page.locator("#mobile-menu"),
      button = page.locator("button[aria-controls=mobile-menu]");
    await button.click();
    await page.clock.runFor(1000);
    await expect(menu).toHaveCSS("transform", "none");
    await page.clock.pauseAt(Date.now() + 60_000);
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    await page.clock.runFor(1000);
    await expect(menu).toHaveCSS("opacity", "1");
    await expect(menu).toHaveCSS("transform", "none");
    await page.keyboard.press("Escape");
    await page.clock.runFor(1000);
    await expect(menu).toBeHidden();
  });
  test("keeps the keyboard inside and gives it back, and Back closes it", async ({ page }) => {
    await page.goto("/blog");
    await page.goto("/");
    const menu = page.locator("#mobile-menu"),
      button = page.locator("button[aria-controls=mobile-menu]");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(menu).toBeVisible();
    for (const key of ["Tab", "Shift+Tab"])
      for (let i = 1; i <= 10; i++) {
        await page.keyboard.press(key);
        expect(
          await page.evaluate(() => Boolean(document.activeElement?.closest("header"))),
          `The keyboard left the open menu after ${i} times ${key}`,
        ).toBe(true);
      }
    await menu.getByRole("link", { name: "Skills" }).focus();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button, "The keyboard should be back on the button of the menu").toBeFocused();
    await button.click();
    await expect(menu).toBeVisible();
    await page.goBack();
    await expect(menu, "Back should close the menu").toBeHidden();
    await expect(page, "Back should not leave the page while the menu is open").toHaveURL(/\/$/);
    // Nothing is left behind that would need an extra Back
    await page.goBack();
    await expect(page).toHaveURL(/\/blog$/);
  });
  test("leads to a section, and one Back returns to the very place, also for somebody quick", async ({ page }) => {
    await page.goto("/blog");
    await page.goto("/");
    const menu = page.locator("#mobile-menu"),
      button = page.locator("button[aria-controls=mobile-menu]");
    const { x, y, width, height } = (await button.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
    // The section, not its title: that one rises a little as it comes in
    const section = page.locator("#about");
    await standsStill(section);
    // There in one go and pressed at once, before the page names the place by itself. button.click() would first wait until everything is still
    await scrollToY(page, await section.evaluate((e) => window.scrollY + e.getBoundingClientRect().top + 200));
    const was = await section.evaluate((e) => e.getBoundingClientRect().top);
    await page.mouse.click(x + width / 2, y + height / 2);
    await menu.getByRole("link", { name: "Skills" }).click();
    await landsOn(page, "skills");
    await page.goBack();
    await expect(page).toHaveURL(/\/#about$/);
    await staysAt(section, was, 8);
    await expect(menu).toBeHidden();
    await page.goBack();
    await expect(page).toHaveURL(/\/blog$/);
  });
  test("stays when it is closed and opened again at once, and the page behind it stays out of reach", async ({
    page,
  }) => {
    await page.goto("/blog");
    const menu = page.locator("#mobile-menu"),
      button = page.locator("button[aria-controls=mobile-menu]");
    await button.click();
    await expect(menu).toBeVisible();
    // Both presses in one go. The browser tells of the step back only after that, so it always comes too late
    await button.evaluate(async (menuButton: HTMLElement) => {
      const told = new Promise((done) => {
        window.addEventListener("popstate", done, { once: true });
      });
      menuButton.click();
      await Promise.resolve();
      menuButton.click();
      await told;
    });
    await expect(button, "The late step back closed the menu that had been opened again").toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(menu).toHaveCSS("opacity", "1");
    await expect(page.locator("main"), "The page behind the open menu can be reached").toHaveAttribute("inert");
    await page.goBack();
    await expect(menu).toBeHidden();
    await expect(page, "Back should close the menu, not leave the page").toHaveURL(/\/blog$/);
    await expect(page.locator("main")).not.toHaveAttribute("inert");
  });
  test.describe("for someone who wants less motion", () => {
    test.use({ contextOptions: { reducedMotion: "reduce" } });
    test("only fades", async ({ page }) => {
      await page.clock.install();
      await page.goto("/blog");
      const menu = page.locator("#mobile-menu"),
        button = page.locator("button[aria-controls=mobile-menu]");
      await page.clock.pauseAt(Date.now() + 60_000);
      for (const open of [true, false]) {
        await button.click();
        await page.clock.runFor(100);
        // Half way: it can be seen a little, and it stands in its place
        expect(Number(await menu.evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(0.95);
        await expect(menu).toHaveCSS("transform", "none");
        await page.clock.runFor(1000);
        await expect(menu).toHaveCount(open ? 1 : 0);
      }
    });
  });
});

for (const [device, width, height] of [
  ["a computer", 1280, 800],
  ["a phone", 390, 844],
] as const) {
  test.describe(`Back on ${device}`, () => {
    test.use({ viewport: { width, height }, hasTouch: width < 500, isMobile: width < 500 });
    for (const id of ["projects", "skills", "graph"]) {
      test(`from a project returns to the link that was pressed in #${id}, and so does Forward`, async ({ page }) => {
        // A pressed link that moves by a few pixels is still where the reader looks
        const near = 8;
        await page.goto("/");
        await jumpTo(page, `#${id}`);
        await expect(page).toHaveURL(new RegExp(`/#${id}$`));
        const link = page.locator(`#${id}`).locator("a[href^='/projects/']:visible").first();
        await bringUp(link);
        // Pressed on its way up it would be measured too low, and the page would seem to come back to another place
        await standsStill(link);
        // Measured in the moment of the press: Playwright may still move the page until the link can be pressed
        const pressed = link.evaluate(
          (e) =>
            new Promise<number>((say) => {
              e.addEventListener(
                "click",
                () => {
                  say(Math.round(e.getBoundingClientRect().top));
                },
                { once: true },
              );
            }),
        );
        await link.click();
        const was = await pressed;
        await expect(page).toHaveURL(/\/projects\//);
        // A new page first glides to its top
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
        const next = page.getByRole("link", { name: /^Next project/ });
        await bringUp(next);
        const read = await next.evaluate((e) => Math.round(e.getBoundingClientRect().top));
        await page.goBack();
        await staysAt(link, was, near);
        await page.goForward();
        await staysAt(next, read, near);
      });
    }
  });
}

test("loading the page again keeps the reader where they were", async ({ page }) => {
  await page.goto("/#skills");
  await landsOn(page, "skills");
  await page.mouse.wheel(0, 300);
  const title = page.locator("#skills h2").first();
  await expect.poll(() => title.evaluate((e) => e.getBoundingClientRect().top)).toBeLessThan(-100);
  const kept = () => page.evaluate(() => JSON.stringify(window.history.state));
  await expect
    .poll(
      kept,
      "The place of the reader is not kept with the address. See keepPlace() in components/journey/follow.ts.",
    )
    .toMatch(/"id":"skills","past":[2-9]\d\d/);
  const was = await title.evaluate((e) => Math.round(e.getBoundingClientRect().top));
  await page.reload();
  await staysAt(title, was, 8);
});

/** Jumps to About and scrolls on right after that. Without a wheel, a touch or a key: this is how a screen reader or the search of the browser moves the page */
async function scrollOnInAbout(page: Page) {
  await page.goto("/");
  await page.locator("header").getByRole("link", { name: "About", exact: true }).click();
  await landsOn(page, "about");
  const title = page.locator("#about h2");
  await scrollToY(page, await page.evaluate(() => window.scrollY + 200));
  return { title, was: await title.evaluate((e) => e.getBoundingClientRect().top) };
}

test("Back between two sections returns to where the reader was in the first one, also right after the jump", async ({
  page,
}) => {
  const { title, was } = await scrollOnInAbout(page);
  await page.locator("header").getByRole("link", { name: "Skills", exact: true }).click();
  await landsOn(page, "skills");
  await page.goBack();
  await staysAt(title, was, 2);
});

/** After a jump the page holds its section for a few seconds, because parts above it load late. It may not hold the reader. */
test("a reader who scrolls on right after a jump is not pulled back", async ({ page }) => {
  const { title, was } = await scrollOnInAbout(page);
  // settleOn() would put the page "right" 160 ms after the last scroll, and staysAt() watches for longer than that
  await staysAt(title, was, 2);
});

test.describe("for someone who wants less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("Next in the guide is there at once, without a glide", async ({ page }) => {
    await page.goto("/");
    await jumpTo(page, "#about");
    const next = page
      .getByRole("complementary", { name: "Your guide through this page" })
      .getByRole("button", { name: /^Next/ });
    await expect(next).toContainText("What have I built?");
    // Read in the same moment as the press: a glide has not moved the page yet
    const top = await next.evaluate((button: HTMLElement) => {
      button.click();
      return document.getElementById("projects")?.getBoundingClientRect().top;
    });
    expect(
      Math.abs((top ?? 9999) - 80),
      "The page glides, although the visitor asked for less motion. See scrollToSectionId() in lib/journey.ts.",
    ).toBeLessThanOrEqual(4);
  });
});

test("a box with the keyboard inside does not turn", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  for (const [id, before] of [
    ["projects", "Stop turning"],
    ["about", "Sail through my career"],
  ] as const) {
    await jumpTo(page, `#${id}`);
    const part = page.locator(`#${id}`);
    // on purpose: the boat begins its tour when the chart comes into view. While one card takes the place of another, neither can have the keyboard
    if (id === "about") {
      await expect(part.getByLabel(before)).toHaveValue("0");
      await expect(part.getByRole("heading", { name: "IIT Kharagpur" })).toBeVisible();
    }
    await part.getByLabel(before).focus();
    await page.keyboard.press("Tab");
    // The box shows another job or project after 5 to 9 seconds
    await page.clock.runFor(12_000);
    const now = () =>
      part.evaluate((el) =>
        el.contains(document.activeElement) && !document.activeElement?.closest("[inert]") ? "in the box" : "lost",
      );
    expect(await now(), `#${id} turned by itself and the keyboard is lost`).toBe("in the box");
  }
});

test("the keyboard stays on a button that is busy", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await jumpTo(page, "#graph");
  const what = page.getByRole("button", { name: /^What if/ }),
    words = page.locator("#graph [aria-live]");
  // The first system starts by itself when it comes into view. A press before that would be overtaken by it
  await expect(words).not.toHaveText("Send something through, and follow the light.");
  await what.press("Enter");
  await expect(what, "It plays, so it cannot be pressed again for now").toBeDisabled();
  const [, second, third] = itemAt(SYSTEMS, 0).twist.run;
  await playUntil(
    page,
    5,
    async () => (await words.innerText()) === second?.say,
    "The system never got to its second step.",
  );
  // Only now: the browser takes the keyboard away a moment after the press
  await expect(
    what,
    "The keyboard fell off the button. Use aria-disabled, because the browser takes the keyboard away from a disabled button.",
  ).toBeFocused();
  await page.keyboard.press("Enter");
  // Each step takes 1.9 seconds. Beginning again would need two more of them.
  await expect(words, "A press while it plays should not begin again").toHaveText(third?.say ?? "a third step", {
    timeout: 3000,
  });
});

test("a reader keeps their place when a changed window makes a part above them grow late", async ({ page }) => {
  await page.goto("/#skills");
  await landsOn(page, "skills");
  await page.mouse.wheel(0, 1);
  await page.setViewportSize({ width: 1000, height: 700 });
  // Chrome keeps the page still by itself when something above grows. Safari does not, so this does without.
  await page.locator("#projects").evaluate((above) => {
    document.documentElement.style.overflowAnchor = "none";
    above.style.paddingBottom = "500px";
  });
  await landsOn(page, "skills");
});
