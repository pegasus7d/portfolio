import type { Page } from "@playwright/test";
import sharp from "sharp";

type Rgb = [number, number, number];
const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const light = ([r, g, b]: Rgb) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/**
 * The weakest contrast of any words inside a box, measured on the picture itself: the words are hidden for a moment,
 * so what lies behind them can be seen. Leaves out the small product films, which are pictures, and filled buttons, unless the box is that button.
 */
export async function lowest(page: Page, box: string) {
  const texts = await page
    .locator(box)
    .first()
    .evaluate((root) => {
      const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const found: { x: number; y: number; wide: number; high: number; ink: number[] }[] = [];
      for (const el of [root, ...root.querySelectorAll("*")]) {
        const words = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent?.trim());
        if (!pen || !words || el.closest("[inert], .sw-film, details:not([open]) > :not(summary)")) continue;
        if (el !== root && el.closest(".btn-main")) continue;
        const range = document.createRange();
        range.selectNode(words);
        const r = range.getBoundingClientRect();
        // Not what lies behind the menu or the guide bar
        if (r.width < 4 || r.top < 80 || r.bottom > window.innerHeight - 110) continue;
        pen.clearRect(0, 0, 1, 1);
        pen.fillStyle = getComputedStyle(el).color;
        pen.fillRect(0, 0, 1, 1);
        found.push({ x: r.x, y: r.y, wide: r.width, high: r.height, ink: [...pen.getImageData(0, 0, 1, 1).data] });
      }
      return found;
    });
  if (!texts.length) throw new Error(`No words were found in ${box}, so nothing was measured`);
  // Not their colour: a button would change that slowly, and back again
  const hide = await page.addStyleTag({
    content: "* { -webkit-text-fill-color: transparent !important; text-shadow: none !important; }",
  });
  const { data, info } = await sharp(await page.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  await hide.evaluate((el) => el.parentNode?.removeChild(el));
  let worst = 21;
  for (const { x, y, wide, high, ink } of texts) {
    const all: number[] = [],
      [red = 0, green = 0, blue = 0, solid = 255] = ink,
      part = solid / 255;
    for (let py = Math.floor(y); py < y + high; py += 2)
      for (let px = Math.floor(x); px < x + wide; px += 2) {
        const i = (py * info.width + px) * 3,
          [r = 0, g = 0, b = 0] = data.subarray(i, i + 3),
          over = (paint: number, below: number) => paint * part + below * (1 - part);
        const back = light([r, g, b]),
          word = light([over(red, r), over(green, g), over(blue, b)]);
        all.push((Math.max(back, word) + 0.05) / (Math.min(back, word) + 0.05));
      }
    all.sort((m, n) => m - n);
    // A single bright dot, such as a star behind the glass, does not make a word hard to read
    worst = Math.min(worst, all[Math.floor(all.length * 0.03)] ?? 21);
  }
  return worst;
}
