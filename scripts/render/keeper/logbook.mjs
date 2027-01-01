/** The keeper's logbook: thick, bound in dark red, open in the middle. The left page is full of writing that nobody can read, the right one is empty. */
import { pull, slab, wire } from "../shapes.mjs";
import { V } from "../ship/tools.mjs";

const PAGE = { wide: 0.27, high: 0.37 },
  PAPER = [0.62, 0.52, 0.36],
  INK = [0.022, 0.028, 0.05];

/** How high a page lies at a share of its width, seen from the fold: it comes up out of the fold, and sinks to its edge */
const curved = (t, thick) => thick * (0.25 + 0.75 * Math.sin(Math.min(1, t * 3.2) * (Math.PI / 2))) - 0.006 * t * t;
const across = (side, thick, steps = 26) =>
  Array.from({ length: steps + 1 }, (_, i) => V(((side * i) / steps) * PAGE.wide, curved(i / steps, thick), 0));

/** One line of handwriting: loops of different heights, with gaps between the words */
function written(chance, from, to, z) {
  const words = [];
  let x = from,
    line = [];
  const size = 0.0036;
  while (x < to) {
    const letters = 3 + Math.floor(chance() * 7);
    for (let l = 0; l < letters && x < to; l++) {
      const tall = chance() > 0.78 ? 2.3 : 1,
        below = chance() > 0.88 ? 1.9 : 1,
        wide = size * (0.9 + chance() * 0.5);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2,
          up = Math.sin(a);
        line.push([x + (i / 7) * wide + Math.cos(a) * size * 0.35, z - up * size * (up > 0 ? tall : below * 0.55)]);
      }
      x += wide;
    }
    words.push(line);
    line = [];
    x += size * (1.6 + chance());
  }
  return words;
}

export function logbook(on, { thing, varied, chance }, { ribbon = true } = {}) {
  thing(slab(PAGE.wide * 2 + 0.03, 0.007, PAGE.high + 0.024, 0.003), "cloth", [0.13, 0.03, 0.022], on(0, 0.0035, 0));
  const LEAVES = 9;
  for (const side of [1, -1])
    for (let k = 0; k < LEAVES; k++) {
      const thick = 0.012 + (k / (LEAVES - 1)) * (side < 0 ? 0.022 : 0.018),
        less = (chance() - 0.5) * 0.0022,
        h = PAGE.high / 2 + (chance() - 0.5) * 0.0016;
      thing(
        pull(
          [
            [-h, -0.0016],
            [h, -0.0016],
            [h, 0],
            [-h, 0],
          ],
          across(side, thick).map((p) => p.setX(p.x * (1 + less / PAGE.wide)).setY(p.y + 0.006)),
        ),
        "paper",
        k === LEAVES - 1 ? PAPER : varied(PAPER, 0.7, 0.95),
        on(0, 0, 0),
      );
    }
  const top = (x, side) => curved(Math.abs(x) / PAGE.wide, side < 0 ? 0.034 : 0.03) + 0.0064,
    draw = (points, r, colour = INK) => thing(wire(points, r, 5), "rubber", colour, on(0, 0, 0));
  // Faint lines for date, wind and weather, as in a real log: on the page with writing only
  for (let k = 0; k < 15; k++) {
    const z = -PAGE.high / 2 + 0.05 + k * 0.0205;
    draw(
      Array.from({ length: 18 }, (_, i) => -0.018 - (i / 17) * (PAGE.wide - 0.03)).map((x) =>
        V(x, top(x, -1) - 0.0003, z + 0.0035),
      ),
      0.00022,
      [0.2, 0.14, 0.1],
    );
    if (k > 12) continue;
    for (const word of written(chance, -PAGE.wide + 0.022, -0.03 - (k % 4 === 3 ? 0.11 : chance() * 0.03), z))
      if (word.length > 2)
        draw(
          word.map(([x, zz]) => V(x, top(x, -1), zz)),
          0.00042,
        );
  }
  if (ribbon)
    thing(
      pull(
        [
          [-0.004, 0],
          [0.004, 0],
          [0.004, 0.0006],
          [-0.004, 0.0006],
        ],
        Array.from({ length: 30 }, (_, i) =>
          V(
            0.006 + Math.sin(i * 0.3) * 0.002,
            i < 24 ? 0.0155 : 0.0155 - (i - 24) * 0.0024,
            -PAGE.high / 2 + (i / 29) * (PAGE.high + 0.07),
          ),
        ),
      ),
      "cloth",
      [0.34, 0.03, 0.022],
      on(0, 0, 0),
    );
}
