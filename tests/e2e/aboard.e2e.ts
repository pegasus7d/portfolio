import { carriesItsWords, onEachScreen } from "./pictures";
import { expect, PROJECTS, test } from "./site";

/** Every project page is on board that project's ship. The words lie on the picture, so they must be easy to read there. */
onEachScreen("every project shows its own ship, and its words can be read on it", async (page, shape) => {
  for (const path of PROJECTS) {
    await page.goto(path);
    const ship = page.getByRole("img", { name: /^The deck of the .* ship at night/ });
    // by class: the words on the picture have no name of their own
    await carriesItsWords(page, ship, `${path.replace("/projects/", "")}-${shape}`, ".ab-words");
  }
});

test("someone who asked for less motion gets still lamps", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects/integrations");
  // by class: the light of a lamp is a drawing
  await expect(page.locator(".ab-flame")).toHaveCSS("animation-name", "none");
});
