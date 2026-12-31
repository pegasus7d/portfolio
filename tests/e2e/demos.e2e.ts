import { TOURS, type TourName } from "@/components/demos/tours";
import { expect, playUntil, POSTS, PROJECTS, test } from "./site";

const tours = Object.keys(TOURS) as TourName[];
/** The page a demo lives on. "skills" is the second demo on the AI Workspace page. */
const home = (tour: TourName) => (tour === "skills" ? "/projects/cimba" : [...PROJECTS, ...POSTS].find((p) => p.endsWith(`/${tour}`)));

for (const tour of tours) {
  test(`"Play it for me" reaches the end: ${tour}`, async ({ page }) => {
    const path = home(tour);
    if (!path) throw new Error(`The tour "${tour}" belongs to no page. Name it after a file in content/projects or content/blog.`);
    await page.clock.install();
    await page.goto(path);
    const demo = page.locator(".gd").nth(tour === "skills" ? 1 : 0);
    await demo.scrollIntoViewIfNeeded();
    await demo.getByRole("button", { name: "Play it for me" }).click();
    const caption = demo.locator(".gd-bar p");
    const says = (words: string) => playUntil(page, 25, async () => (await caption.textContent()) === words, `The hand never got to "${words}". Compare the words on the buttons with components/demos/tours.ts.`);
    for (const { say } of TOURS[tour].moments) await says(say);
    await says(`What this means${TOURS[tour].meaning}`);
    await expect(demo.getByRole("button", { name: "Play again" })).toBeVisible();
  });
}

test("a press on the demo stops the hand", async ({ page }) => {
  await page.goto("/projects/cimba");
  const demo = page.locator(".gd").first();
  await demo.getByRole("button", { name: "Play it for me" }).click();
  await expect(demo.getByRole("button", { name: "Stop" })).toBeVisible();
  await demo.locator(".ws-pane").click({ position: { x: 4, y: 4 } });
  await expect(demo.getByRole("button", { name: "Play it for me" })).toBeVisible();
});
