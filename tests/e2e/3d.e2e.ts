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
