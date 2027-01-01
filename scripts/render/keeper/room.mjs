/**
 * The keeper's room, halfway up the lighthouse: round, lined with dark boards, with one deep window to the harbour.
 * Measured from the middle of its floor. The window is straight ahead (-z), x runs to the right.
 */
import { at, pull, sawn, slab } from "../shapes.mjs";
import { COLOUR, V } from "../ship/tools.mjs";

const ROUND = 2,
  HIGH = 2.5;
/** The opening in the wall, and how thick the tower is there */
export const WINDOW = { half: 0.5, sill: 0.9, head: 2.12, deep: 0.62 };

export function room({ all, put, thing, varied }) {
  const dark = (a = 0.42, b = 0.66) => varied(COLOUR.oak, a, b),
    BOARDS = 88,
    gap = Math.asin((WINDOW.half + 0.05) / ROUND);
  for (let k = 0; k < BOARDS; k++) {
    const a = ((k + 0.5) / BOARDS) * Math.PI * 2,
      turned = Math.atan2(Math.sin(a), Math.cos(a)),
      board = (from, to) => {
        const on = put(Math.sin(a) * ROUND, (from + to) / 2, -Math.cos(a) * ROUND, -a);
        thing(slab(0.137, to - from, 0.024, 0.006), "desk", dark(), on);
        // What is behind the gaps between two boards is dark, or the night would shine in
        thing(slab(0.2, to - from + 0.02, 0.03), "tar", COLOUR.black, on.clone().multiply(at(0, 0, -0.05)));
      };
    if (Math.abs(turned) > gap) board(0, HIGH);
    else {
      board(0, WINDOW.sill - 0.03);
      board(WINDOW.head + 0.03, HIGH);
    }
  }
  // A rail halfway up the wall
  for (const y of [0.1, 0.84])
    thing(
      pull(
        sawn(0.1, 0.03, 0.006),
        Array.from({ length: 60 }, (_, i) => {
          const a = 0.34 + (i / 59) * (Math.PI * 2 - 0.68);
          return V(Math.sin(a) * (ROUND - 0.03), y, -Math.cos(a) * (ROUND - 0.03));
        }),
        { turn: () => Math.PI / 2 },
      ),
      "desk",
      dark(0.6, 0.7),
    );
  for (let k = -15; k <= 15; k++)
    thing(slab(0.136, 0.03, 4.4, 0.005), "desk", dark(0.5, 0.8), put(k * 0.14, -0.015, 0));
  for (let k = -15; k <= 15; k++)
    thing(slab(0.138, 0.03, 4.4, 0.005), "desk", dark(0.3, 0.45), put(k * 0.14, HIGH + 0.02, 0));
  // Below the floor and above the ceiling it is dark as well
  for (const y of [-0.06, HIGH + 0.07]) thing(slab(4.6, 0.02, 4.6), "tar", COLOUR.black, put(0, y, 0));
  for (const x of [-1.15, 0, 1.15]) thing(slab(0.14, 0.17, 4.4, 0.015), "desk", dark(0.5, 0.6), put(x, HIGH - 0.08, 0));
  opening({ all, put, thing });
}

/** A deep recess in the stone, painted white a long time ago, and a frame with six panes at its end */
function opening({ all, put, thing }) {
  const { half, sill, head, deep } = WINDOW,
    middle = (sill + head) / 2,
    high = head - sill,
    z = -ROUND + 0.06 - deep / 2,
    back = -ROUND + 0.1 - deep;
  for (const s of [1, -1])
    thing(slab(0.06, high + 0.12, deep + 0.1), "painted", COLOUR.cream, put(s * (half + 0.03), middle, z));
  thing(slab(half * 2 + 0.12, 0.06, deep + 0.1), "painted", COLOUR.cream, put(0, head + 0.03, z));
  thing(slab(half * 2 + 0.2, 0.045, deep + 0.16, 0.014), "desk", COLOUR.oak, put(0, sill - 0.02, z + 0.06));
  // The wall around it, seen from outside, so no light comes past the recess
  for (const s of [1, -1])
    thing(slab(1.6, HIGH + 0.4, 0.06), "tar", COLOUR.black, put(s * (half + 0.86), HIGH / 2, back + 0.06));
  for (const [y, h] of [
    [sill / 2 - 0.05, sill],
    [(head + HIGH) / 2 + 0.16, HIGH - head + 0.2],
  ])
    thing(slab(half * 2 + 0.3, h, 0.06), "tar", COLOUR.black, put(0, y, back + 0.06));
  for (const s of [1, -1]) {
    thing(slab(0.07, high, 0.06, 0.01), "desk", COLOUR.oak, put(s * (half - 0.035), middle, back));
    thing(slab(half * 2, 0.07, 0.06, 0.01), "desk", COLOUR.oak, put(0, middle + s * (high / 2 - 0.035), back));
  }
  thing(slab(0.028, high, 0.035, 0.006), "desk", COLOUR.oak, put(0, middle, back));
  for (const y of [-high / 6, high / 6])
    thing(slab(half * 2, 0.024, 0.035, 0.006), "desk", COLOUR.oak, put(0, middle + y, back));
  const pane = pull(
    [
      [-half, 0],
      [half, 0],
    ],
    [V(0, -high / 2, 0), V(0, high / 2, 0)],
    { up: V(0, 0, 1) },
  );
  all.add(pane, "glass", { matrix: put(0, middle, back) });
}
