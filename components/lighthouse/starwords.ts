/** A part of the screen, in pixels */
export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
/** Half of a star, in pixels. The words begin right below it, or end right above it. */
const STAR = 16;

const shared = (a: Area, b: Area) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/**
 * Finds the place for the words of a star: whole inside the free part of the screen, off the tower where there is room, and
 * near their star. It answers how far to move them from right below the star. `before` is the place they have now:
 * they only leave it for a clearly better one, so they do not jump while the page moves.
 */
export function placeWords(
  star: { x: number; y: number },
  { wide, high }: { wide: number; high: number },
  free: Area,
  tower: Area,
  before = 0,
) {
  const inside = (x: number) => Math.max(free.left + wide / 2, Math.min(free.right - wide / 2, x));
  const below = star.y + STAR,
    above = star.y - STAR - high;
  const places = [below, above].flatMap((y) =>
    // Under the star, and to the left and to the right of the tower
    [star.x, tower.left - wide / 2, tower.right + wide / 2].map((x) => ({ x: inside(x), y })),
  );
  const rated = places.map(({ x, y }, which) => {
    const words = { left: x - wide / 2, right: x + wide / 2, top: y, bottom: y + high },
      hidden = wide * high - shared(words, free),
      far = Math.abs(x - star.x) + (y < star.y ? 24 : 0);
    // Whole words first. Then they may touch the tower a little rather than stand far from their star
    return { which, x, y, cost: hidden * 10 + shared(words, tower) + far * 30 - (which === before ? 1500 : 0) };
  });
  const best = rated.reduce((a, b) => (b.cost < a.cost ? b : a));
  return { which: best.which, x: best.x - star.x, y: best.y - below };
}
