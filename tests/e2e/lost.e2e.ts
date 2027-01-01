import { carriesItsWords, onEachScreen } from "./pictures";
import { expect } from "./site";

/** An address that does not exist: the small boat in the fog, and the way home */
onEachScreen(
  "the page not found shows the boat in the fog, and its button leads home",
  async (page, shape, troubles) => {
    expect((await page.goto("/no-such-page"))?.status()).toBe(404);
    // by class: the words on the picture have no name of their own
    await carriesItsWords(page, page.getByRole("img", { name: /^A small red boat/ }), `lost-${shape}`, ".lost-words");
    await page.getByRole("link", { name: "Back to home" }).click();
    await expect(page).toHaveURL("/");
    // The one page where a 404 is right
    expect(troubles.splice(0).filter((t) => !t.includes("404"))).toEqual([]);
  },
);
