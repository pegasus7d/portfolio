import { devices } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { expect, landsOn, scrollToY, staysAt, test } from "./site";

/** Opens the resume by keyboard, tries to leave it by keyboard, closes it, and looks for the way back */
async function keyboardStaysInside(page: Page, link: ReturnType<Page["locator"]>) {
  await link.focus();
  await page.keyboard.press("Enter");
  const sheet = page.getByRole("dialog", { name: "Resume" });
  await expect(sheet).toBeVisible();
  const paper = sheet.locator("[data-paper]"); // by class: the sheet of paper around all the words
  await expect(paper, "The paper should get the keyboard, so the arrow keys scroll it").toBeFocused();
  await expect(sheet).toContainText("Cimba.ai");
  expect(
    await sheet.evaluate((d) => d.scrollWidth - d.clientWidth),
    "The resume is wider than the screen",
  ).toBeLessThanOrEqual(0);

  const stops = await sheet.locator("a[href], button").count();
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let i = 0; i < stops + 2; i++) {
      await page.keyboard.press(key);
      expect(
        await sheet.evaluate((d) => d.contains(document.activeElement)),
        `The keyboard left the resume after ${i + 1} times ${key}`,
      ).toBe(true);
    }
  }
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(link, "The keyboard should be back on the link that opened the resume").toBeFocused();
}

test("the resume keeps the keyboard inside and gives it back", async ({ page }) => {
  await page.goto("/");
  await keyboardStaysInside(page, page.locator("header").getByRole("link", { name: "Resume", exact: true }));
  expect(await page.evaluate(() => window.scrollY), "Without the 3D world there is no chest to go to").toBe(0);
});

/** Opens the resume from the menu with the keyboard, and gives back the link */
async function openedByKeyboard(page: Page) {
  await page.goto("/");
  const link = page.locator("header").getByRole("link", { name: "Resume", exact: true });
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Resume" })).toBeVisible();
  return link;
}
/** Takes a link out of the picture for a moment when the browser steps back in its history, as it happens to the chest. Times in ms */
const hideAfterBack = (link: Locator, time: { delay: number; duration: number }) =>
  link.evaluate((el: HTMLElement, time) => {
    const goAway = () => el.animate({ visibility: ["hidden", "hidden"] }, time);
    addEventListener("popstate", goAway, { once: true });
  }, time);

for (const [when, delay] of [
  ["shows itself only a moment after the resume is closed", 0],
  ["has the keyboard already, and goes out of the picture for a moment", 80],
] as const)
  test(`the keyboard comes back also when the link ${when}`, async ({ page }) => {
    const link = await openedByKeyboard(page);
    // Like the chest, which is out of the picture for a few frames while the browser steps back in its history
    await hideAfterBack(link, { delay, duration: 100 });
    const step = page.evaluate(() =>
      new Promise((done) => addEventListener("popstate", done, { once: true })).then(() => 0),
    );
    await page.keyboard.press("Escape");
    await step;
    await link.evaluate((el) => Promise.all(el.getAnimations().map((away) => away.finished)).then(() => 0));
    await expect(link, "The link came back into the picture, but the keyboard did not go to it").toBeFocused();
  });

test("on a screen with many pictures a second the keyboard is looked after just as long", async ({ page }) => {
  // Every picture says that it took 5 ms, so 30 of them are soon over and half a second is not
  await page.addInitScript(() => {
    const real = window.requestAnimationFrame.bind(window);
    let now = 0,
      last = 0;
    window.requestAnimationFrame = (then) =>
      real((picture) => {
        // Several parts of the page ask for the same picture
        if (picture > last) now += 5;
        last = picture;
        then(now);
      });
  });
  const link = await openedByKeyboard(page);
  await hideAfterBack(link, { delay: 0, duration: 1300 });
  await page.keyboard.press("Escape");
  await expect(link, "Count the time in ms in lib/on-top.ts, and not the pictures").toBeFocused();
});

test("a closed resume can be opened again at once, also while the keyboard waits for its link", async ({ page }) => {
  const link = await openedByKeyboard(page),
    sheet = page.getByRole("dialog", { name: "Resume" });
  await link.evaluate((el: HTMLElement) => {
    const goAway = () => {
      el.animate({ visibility: ["hidden", "hidden"] }, 2000);
      // Any link to the resume would do, and this page has only one
      void el.animate([], 100).finished.then(() => {
        el.click();
      });
    };
    addEventListener("popstate", goAway, { once: true });
  });
  // It may be open again before anybody can look, so the page counts. And closed it can still be seen: the paper fades away
  const seen = await sheet.evaluateHandle((dialog: HTMLDialogElement) => {
    const notes = { dialog, closed: 0 },
      onClose = () => notes.closed++;
    dialog.addEventListener("close", onClose, { once: true });
    return notes;
  });
  await page.keyboard.press("Escape");
  await expect.poll(() => seen.evaluate(({ closed }) => closed)).toBe(1);
  await expect
    .poll(() => seen.evaluate(({ dialog }) => dialog.open), "It still counted as open, so the press did nothing")
    .toBe(true);
});

test("a press beside the paper closes the resume, a press on it does not", async ({ page }) => {
  await page.goto("/blog");
  await page.locator("header").getByRole("link", { name: "Resume", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Resume" });
  await sheet.getByRole("heading", { level: 3 }).click();
  await expect(sheet).toBeVisible();
  await page.mouse.click(8, 400);
  await expect(sheet).toBeHidden();
});

test("the download is the real PDF", async ({ page, request }) => {
  await page.goto("/");
  await page.locator("header").getByRole("link", { name: "Resume", exact: true }).click();
  const save = page.getByRole("link", { name: "Download PDF" }).first();
  const file = await request.get((await save.getAttribute("href")) ?? "");
  expect((await file.body()).subarray(0, 5).toString()).toBe("%PDF-");
});

test("printing with the resume open gives the whole resume on two sheets, and nothing else", async ({ page }) => {
  await page.goto("/");
  await page.locator("header").getByRole("link", { name: "Resume", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Resume" })).toBeVisible();
  const sheets = (await page.pdf({ format: "A4" })).toString("latin1").match(/\/Type\s*\/Page\b/g) ?? [];
  expect(
    sheets,
    "It once printed the first screen of the resume again and again. See @media print in components/resume/resume.css.",
  ).toHaveLength(2);
  await page.emulateMedia({ media: "print" });
  await expect(
    page.getByRole("heading", { name: "Debayan Biswas" }),
    "The page behind the resume is printed as well",
  ).toHaveCount(1);
  await expect(page.getByText("Kharagpur, West Bengal"), "The end of the resume is missing").toBeVisible();
});

test("Back closes the resume, and only the next Back leaves the page", async ({ page }) => {
  await page.goto("/blog");
  await page.locator("header").getByRole("link", { name: "About", exact: true }).click();
  await landsOn(page, "about");
  await scrollToY(page, await page.evaluate(() => window.scrollY + 200));
  const title = page.locator("#about h2");
  const resume = page.locator("header").getByRole("link", { name: "Resume", exact: true }),
    sheet = page.getByRole("dialog", { name: "Resume" });
  await resume.click();
  await expect(sheet).toBeVisible();
  const was = await title.evaluate((e) => e.getBoundingClientRect().top);
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/\/#about$/);
  await staysAt(title, was, 2);
  await expect(resume).toBeFocused();
  // Closed in another way it leaves nothing behind that would need an extra Back
  await resume.click();
  await expect(sheet).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect.poll(() => page.evaluate(() => JSON.stringify(window.history.state).includes("resume"))).toBe(false);
  await page.goBack();
  await expect(page).toHaveURL(/\/blog$/);
});

test.describe("on a phone", () => {
  const { viewport, hasTouch, isMobile, userAgent } = devices["Pixel 7"];
  test.use({ viewport, hasTouch, isMobile, userAgent });
  test("the resume opens from the menu, and Escape closes only the resume", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).tap();
    const [contact, resume] = await page.locator("#mobile-menu li a").evaluateAll((all) =>
      all.slice(-2).map((a) => {
        const { color, backgroundColor, height, textAlign } = getComputedStyle(a);
        return { color, backgroundColor, height, textAlign, left: a.getBoundingClientRect().left };
      }),
    );
    expect(resume, "Resume should look like every other entry of the menu").toEqual(contact);
    await keyboardStaysInside(page, page.locator("#mobile-menu").getByRole("link", { name: "Resume", exact: true }));
    await expect(page.locator("#mobile-menu")).toBeVisible();
  });
  test("Back closes the resume that lies over the menu, and the next Back the menu", async ({ page }) => {
    await page.goto("/blog");
    const menu = page.locator("#mobile-menu"),
      sheet = page.getByRole("dialog", { name: "Resume" });
    await page.getByRole("button", { name: "Open menu" }).tap();
    await menu.getByRole("link", { name: "Resume", exact: true }).tap();
    await expect(sheet).toBeVisible();
    await page.goBack();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Close menu" }).last()).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toBeVisible();
    await page.goBack();
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/\/blog$/);
  });
});
