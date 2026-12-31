import { isTour, TOURS } from "@/components/demos/tours";
import type { TourName } from "@/components/demos/tours";
import { bringUp, demoOn, expect, playUntil, POSTS, PROJECTS, test } from "./site";

const tours = Object.keys(TOURS).filter(isTour);
/** The page a demo lives on. "skills" is the second demo on the AI Workspace page. */
const home = (tour: TourName) => (tour === "skills" ? "/projects/cimba" : [...PROJECTS, ...POSTS].find((p) => p.endsWith(`/${tour}`)));

for (const tour of tours) {
  test(`"Play it for me" reaches the end: ${tour}`, async ({ page }) => {
    const path = home(tour);
    if (!path) throw new Error(`The tour "${tour}" belongs to no page. Name it after a file in content/projects or content/blog.`);
    await page.clock.install();
    await page.goto(path);
    const demo = demoOn(page, tour === "skills" ? 1 : 0);
    await bringUp(demo);
    await demo.getByRole("button", { name: "Play it for me" }).click();
    // by class: the sentence beside the button changes all the time, so it has no name
    const caption = demo.locator(".gd-bar p");
    const says = (words: string) => playUntil(page, 25, async () => (await caption.textContent()) === words, `The hand never got to "${words}". Compare the words on the buttons with components/demos/tours.ts.`);
    for (const { say } of TOURS[tour].moments) await says(say);
    await says(`What this means${TOURS[tour].meaning}`);
    await expect(demo.getByRole("button", { name: "Play again" })).toBeVisible();
  });
}

test("a press on the demo stops the hand", async ({ page }) => {
  await page.goto("/projects/cimba");
  const demo = demoOn(page);
  await demo.getByRole("button", { name: "Play it for me" }).click();
  await expect(demo.getByRole("button", { name: "Stop" })).toBeVisible();
  // by class: any empty spot in the demo will do
  await demo.locator(".ws-pane").click({ position: { x: 4, y: 4 } });
  await expect(demo.getByRole("button", { name: "Play it for me" })).toBeVisible();
});

test("the search demo starts with the numbers of the resume, and every step adds up", async ({ page }) => {
  await page.goto("/");
  const slider = page.getByRole("slider", { name: "Searches, one after another" });
  const demo = page.getByRole("figure", { name: "Drag to add slow searches, one after another" });
  await page.getByRole("button", { name: /^Cimba.ai/ }).click();
  await bringUp(slider);
  // It plays by itself first. A change before that would be overwritten
  await expect(slider).toHaveValue("100");
  /** Every time in the demo in ms: before, after, and what is saved */
  const times = async () => [...(await demo.innerText()).matchAll(/([\d.]+) (ms|s)\b/g)].map(([, n, unit]) => Math.round(Number(n) * (unit === "s" ? 1000 : 1)));
  await slider.fill("1");
  await expect(demo).toContainText("1 search, 155 ms less waiting");
  expect(await times()).toEqual([210, 55, 155]);
  for (const searches of [2, 4, 5, 37, 97, 100]) {
    await slider.fill(String(searches));
    await expect(demo).toContainText(`${searches} searches`);
    const [before = 0, after = 0, saved] = await times();
    expect(saved, `At ${searches} searches the two times and what is saved do not add up`).toBe(before - after);
    expect(before / after, `At ${searches} searches it is not nearly four times faster`).toBeCloseTo(3.8, 0);
  }
});
