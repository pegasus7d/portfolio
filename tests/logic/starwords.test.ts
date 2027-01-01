import { expect, test } from "bun:test";
import { placeWords } from "@/components/lighthouse/starwords";

const WORDS = { wide: 240, high: 120 },
  /** A phone, without its edges, the menu and the bar at its foot */
  FREE = { left: 16, top: 80, right: 374, bottom: 690 },
  TOWER = { left: 205, right: 285, top: 350, bottom: 640 };
const at = (x: number, y: number, tower = TOWER, before?: number) => {
  const move = placeWords({ x, y }, WORDS, FREE, tower, before),
    left = x + move.x - WORDS.wide / 2,
    top = y + 16 + move.y;
  return { left, right: left + WORDS.wide, top, bottom: top + WORDS.high, which: move.which };
};

test("the words of a star at the edge of a phone stay whole on the screen", () => {
  for (const x of [20, 105, 277, 337, 380]) {
    const { left, right, top, bottom } = at(x, 180);
    expect(left).toBeGreaterThanOrEqual(FREE.left);
    expect(right).toBeLessThanOrEqual(FREE.right);
    expect(top).toBeGreaterThanOrEqual(FREE.top);
    expect(bottom).toBeLessThanOrEqual(FREE.bottom);
  }
});

test("the words go above a star beside the tower, where nothing is behind them", () => {
  const { bottom } = at(337, 380);
  expect(bottom).toBeLessThanOrEqual(380);
});

test("the words stand right below a star that has room", () => {
  const far = { left: 900, right: 950, top: 0, bottom: 10 };
  expect(at(195, 200, far)).toMatchObject({ left: 75, top: 216 });
});

test("the words do not jump while the page moves a little", () => {
  const first = at(337, 365).which;
  expect(at(337, 362, TOWER, first).which).toBe(first);
});

test("the words stay whole on every screen from a small phone to an upright tablet, wherever the star stands", () => {
  const cut: string[] = [];
  for (const [width, height] of [
    [320, 568],
    [320, 640],
    [390, 844],
    [430, 932],
    [768, 1024],
    [844, 390],
    [667, 375],
    [1024, 600],
  ] as const) {
    const free = { left: 16, top: 80, right: width - 16, bottom: height - (height < 500 ? 72 : 180) };
    // The tower in the middle, as on a phone, and far on the side, as on a wide screen
    for (const middle of [0.5, 0.64, 0.8])
      for (let x = 0; x <= width; x += 20)
        for (let y = 20; y <= height * 0.6; y += 20) {
          const tower = {
              left: width * middle - 35,
              right: width * middle + 35,
              top: height * 0.2,
              bottom: height * 0.6,
            },
            move = placeWords({ x, y }, WORDS, free, tower),
            left = x + move.x - WORDS.wide / 2,
            top = y + 16 + move.y;
          if (left < 0 || left + WORDS.wide > width || top < 0 || top + WORDS.high > height)
            cut.push(`${width}x${height}, star at ${x}, ${y}`);
        }
  }
  expect(cut).toEqual([]);
});
