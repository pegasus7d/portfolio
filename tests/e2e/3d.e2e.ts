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
  await expect(page.locator("#intro canvas")).toHaveAttribute("data-scene", "ready", { timeout: 20_000 });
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
