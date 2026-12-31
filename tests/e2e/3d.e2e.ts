import { lowest } from "./contrast";
import type { Page } from "@playwright/test";
import { expect, jumpTo, landsOn, test } from "./site";

/** The same promises as in the flat picture, on a real graphics chip. Machines without one, like GitHub's, skip these. */
test.beforeEach(async ({ page }) => {
  const chip = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "none";
  });
  test.skip(/none|swiftshader|llvmpipe|software|basic render/i.test(chip), `This machine has no graphics chip (${chip}), so the site shows its flat picture. The tests in "flat" cover that.`);
});

test("the island is drawn, and the opening is gone once the map is up", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".world")).toHaveAttribute("data-world", /ready|afloat/, { timeout: 20_000 });
  await jumpTo(page, "#about");
  await expect(page.locator("#intro h1")).toBeHidden();
  await expect(page.locator(".hl-box")).toBeHidden();
  await page.locator("header").getByRole("link", { name: "Contact", exact: true }).click();
  await landsOn(page, "contact");
});

test("the harbour is drawn, and a role brings its best ships in", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, ".hb");
  await expect(page.locator(".hb-stage")).toHaveAttribute("data-mode", "sea", { timeout: 20_000 });
  await page.getByRole("button", { name: "Platform", exact: true }).click();
  const best = page.locator(".hb-names button[data-place='1']");
  await expect(best).toBeVisible();
  await expect(best).toContainText("Distributed");
});

test("words on night glass can always be read, also while the beam passes", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, ".sw article");
  await expect(page.locator(".world")).toHaveAttribute("data-world", "afloat", { timeout: 20_000 });
  for (const box of [".vy-jobs", ".sw article", ".hb-card", ".fl-sky", "#contact .box"]) {
    await page.locator(box).evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "center" }));
    await page.waitForTimeout(1200);
    // The worst moment: every light on at once, at full strength, where the words begin
    await page.locator(`${box} > .lit`).evaluate((lit) => {
      const style = document.createElement("style");
      style.id = "worst";
      style.textContent = `.lit [data-part="gleam"], .lit [data-part="rim"] { opacity: 1 !important; transform: translateX(-25%) !important; } .lit [data-part="flash"] { opacity: .4 !important; }`;
      lit.ownerDocument.head.append(style);
    });
    expect(await lowest(page, box), `The words in ${box} are too weak on the glass. Make --glass-deep-high and --glass-deep-low denser in app/globals.css, or the gleam weaker in components/world/boxes.css.`).toBeGreaterThanOrEqual(4.5);
    await page.evaluate(() => document.getElementById("worst")?.remove());
  }
});

test("the real light moves over a box, and a box goes calm when the world gives up", async ({ page }) => {
  await page.goto("/");
  await jumpTo(page, "#contact .btn-primary");
  await expect(page.locator(".world")).toHaveAttribute("data-world", "afloat", { timeout: 20_000 });
  const light = (part: string) => page.locator(`#contact .box [data-part="${part}"]`).evaluate((el) => Number(getComputedStyle(el).opacity));
  await expect.poll(() => light("dawn"), "It is morning in the world but not on the box. See lightBoxes() in components/world/boxes.ts.").toBeGreaterThan(0.95);
  const places = new Set<string>();
  await expect.poll(async () => { places.add(await page.locator("#contact .box [data-part='rim']").evaluate((el: HTMLElement) => el.style.transform)); return places.size; }, "The beam does not run along the edge of the box.").toBeGreaterThan(3);
  const pane = () => page.locator("#contact .box > .lit").evaluate((el) => getComputedStyle(el).backgroundImage + getComputedStyle(el, "::before").content);
  expect(await pane(), "With the world behind it a box lets some of it through").toContain("rgba(");
  await page.emulateMedia({ contrast: "more" });
  await expect.poll(pane, "Someone who asks for more contrast still gets see-through glass. A rule in components/world/boxes.css is stronger than the calm version.").toBe("nonenone");
  await page.emulateMedia({ contrast: "no-preference" });
  const transparency = await page.context().newCDPSession(page);
  await transparency.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
  await expect.poll(pane, "Someone who asks for less transparency still gets see-through glass").not.toContain("rgba(");
  await transparency.send("Emulation.setEmulatedMedia", { features: [] });
  await page.locator(".world canvas").evaluate((el) => el.dispatchEvent(new Event("webglcontextlost", { cancelable: true })));
  await expect(page.locator(".world")).toHaveAttribute("data-world", "flat");
  await expect.poll(() => light("gleam"), "The world is gone and its beam still lies on the box. See stop() in components/world/boxes.ts.").toBe(0);
});

test("a reader keeps their place when the graphics chip gives out", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".world")).toHaveAttribute("data-world", /ready|afloat/, { timeout: 20_000 });
  await jumpTo(page, "#graph");
  const top = () => page.locator("#graph").evaluate((el) => Math.round(el.getBoundingClientRect().top));
  await expect.poll(async () => { const a = await top(); await page.waitForTimeout(300); return Math.abs(a - (await top())); }).toBeLessThan(2);
  const before = await top();
  await page.locator(".world canvas").evaluate((el) => el.dispatchEvent(new Event("webglcontextlost", { cancelable: true })));
  await expect(page.locator(".world")).toHaveAttribute("data-world", "flat");
  await expect.poll(async () => Math.abs((await top()) - before), "The page got shorter and took the reader to another chapter. See keepPlace() in components/world/course.ts.").toBeLessThan(8);
  await expect(page.locator(".hb-stage")).toHaveAttribute("data-mode", "list");
});

test.describe("the chest with the resume", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // The rest of the night loads when a visitor comes near, and the chest is part of it
    await jumpTo(page, "#contact");
    await expect(page.locator("[data-chest]")).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("[data-chest]"), "Nobody has opened it yet, so its lid should be shut").toHaveAttribute("data-chest", "new");
  });

  for (const [name, open] of [
    ["a press", (page: Page) => page.locator("[data-chest]").click()],
    ["Enter", (page: Page) => page.locator("[data-chest]").press("Enter")],
    ["the space bar", (page: Page) => page.locator("[data-chest]").press("Space")],
  ] as const) {
    test(`${name} opens it, and it stays ajar after closing`, async ({ page }) => {
      const chest = page.locator("[data-chest]"), sheet = page.getByRole("dialog", { name: "Resume" });
      await open(page);
      await expect(sheet, `${name} should open the resume from the chest`).toBeVisible();
      await expect(sheet).toContainText("Cimba.ai");
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await expect(chest, "The keyboard should be back on the chest").toBeFocused();
      await expect(chest, "Once found, the chest should stay a little open").toHaveAttribute("data-chest", "found");
    });
  }

  test("it is ajar as well after the resume was opened from the menu", async ({ page }) => {
    await page.locator("header").getByRole("link", { name: "Resume", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Resume" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-chest]")).toHaveAttribute("data-chest", "found");
  });
});
