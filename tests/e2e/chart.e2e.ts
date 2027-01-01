import { bringUp, expect, test } from "./site";

/** Moves the boat to many places on the career chart, and measures how far it is from the line that is drawn there */
const SEED = Number(process.env.SEED ?? 5),
  PLACES = 60;

for (const [screen, width] of [
  ["wide", 1280],
  ["tall", 390],
] as const) {
  test(`the boat stays on its route on the ${screen} career chart`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await bringUp(page.getByRole("slider", { name: "Sail through my career" }));
    // The boat sails by itself until someone pauses it
    await page.getByRole("button", { name: "Pause the voyage" }).click();
    await expect(page.getByRole("button", { name: "Play the voyage" })).toBeVisible();
    // by class: the boat and its line are a drawing, without words
    const off = await page.locator(`.vy-${screen} svg`).evaluate(
      async (svg, { seed, places }) => {
        const slider = document.querySelector<HTMLInputElement>(".vy-slider input"),
          boat = svg.querySelector<SVGGElement>(".vy-boat");
        const lines = [...svg.querySelectorAll<SVGPathElement>(".vy-route")].map((l) =>
          Array.from({ length: 401 }, (_, i) => l.getPointAtLength((i / 400) * l.getTotalLength())),
        );
        if (!slider || !boat || !lines.length) throw new Error("The chart has no slider, no boat or no route");
        const found: string[] = [],
          seen = new Set<string>();
        let now = seed;
        for (let i = 0; i < places; i++) {
          now = (now * 16807) % 2147483647;
          const p = Math.round((now / 2147483647) * lines.length * 100) / 100;
          Reflect.set(HTMLInputElement.prototype, "value", String(p), slider);
          slider.dispatchEvent(new Event("input", { bubbles: true }));
          await new Promise(requestAnimationFrame);
          const [x = NaN, y = NaN] = (boat.getAttribute("transform") ?? "").match(/-?[\d.]+/g)?.map(Number) ?? [];
          seen.add(`${x} ${y}`);
          const leg = lines[Math.min(lines.length - 1, Math.floor(p))] ?? [];
          const gap = Math.min(...leg.map((q) => Math.hypot(q.x - x, q.y - y)));
          if (!(gap < 1.5)) found.push(`at ${p} it is ${gap.toFixed(1)} away`);
        }
        if (seen.size < places / 2) throw new Error("The boat does not follow the slider");
        return found;
      },
      { seed: SEED, places: PLACES },
    );
    expect(off, `The boat left its route. See it again with: SEED=${SEED} bun run test:e2e chart`).toEqual([]);
  });
}
