/** The wheelhouse, and what is seen of it through its windows. */
import { Matrix4 } from "three";
import { ball, drum, pull, ring, slab, spun } from "../shapes.mjs";
import { COLOUR, V, WARM } from "./tools.mjs";

/** Boards painted cream, real windows, and a room behind them with its lamp on */
export function wheelhouse({ all, ship, lamps, floor, put, place, thing, some, varied }) {
  const H = { front: -2.2, back: -4.6, half: 1.25, foot: 1.0, sill: 2.28, head: 3.02, top: 3.34 };
  const boards = (x0, x1, y0, y1, z) => {
    const n = Math.max(1, Math.round((x1 - x0) / 0.115)),
      w = (x1 - x0) / n;
    for (let i = 0; i < n; i++)
      thing(
        slab(w - 0.004, y1 - y0, 0.04, 0.007),
        "painted",
        y1 <= 1.75 ? ship.trim : COLOUR.cream,
        put(x0 + w * (i + 0.5), (y0 + y1) / 2, z + some(-0.0012, 0.0012)),
      );
  };
  boards(-H.half - 0.06, H.half + 0.06, H.foot, 1.72, H.front + 0.03);
  thing(slab(2.68, 0.05, 0.12, 0.012), "wood", COLOUR.oak, put(0, 1.74, H.front + 0.05, 0, 0, 0));
  boards(-H.half, H.half, 1.765, H.sill, H.front);
  boards(-H.half, H.half, H.head, H.top, H.front);
  const PANES = [-0.79, 0, 0.79],
    HALF = 0.32;
  for (const [a, b] of [
    [-H.half, -0.79 - HALF],
    [-0.79 + HALF, -HALF],
    [HALF, 0.79 - HALF],
    [0.79 + HALF, H.half],
  ])
    boards(a, b, H.sill, H.head, H.front);
  for (const x of PANES) {
    for (const [w, h, dx, dy] of [
      [HALF * 2 + 0.1, 0.06, 0, -0.37],
      [HALF * 2 + 0.1, 0.05, 0, 0.375],
      [0.05, 0.76, -HALF, 0],
      [0.05, 0.76, HALF, 0],
    ])
      thing(slab(w, h, 0.07, 0.008), "wood", COLOUR.oak, put(x + dx, 2.65 + dy, H.front + 0.02));
    thing(slab(HALF * 2 + 0.16, 0.03, 0.12, 0.008), "wood", COLOUR.oak, put(x, 2.245, H.front + 0.055));
    thing(slab(0.018, 0.72, 0.02, 0.003), "wood", COLOUR.oak, put(x, 2.65, H.front + 0.02));
    thing(slab(HALF * 2, 0.018, 0.02, 0.003), "wood", COLOUR.oak, put(x, 2.74, H.front + 0.02));
    const pane = pull(
      [
        [-HALF, 0],
        [HALF, 0],
      ],
      [V(0, -0.36, 0), V(0, 0.36, 0)],
      { up: V(0, 0, 1) },
    );
    all.add(pane, "glass", { matrix: put(x, 2.65, H.front + 0.02) });
  }
  for (const s of [1, -1]) {
    // The sides, with one window each
    const side = (z0, z1, y0, y1) => {
      const n = Math.round((z1 - z0) / 0.115),
        w = (z1 - z0) / n;
      for (let i = 0; i < n; i++)
        thing(
          slab(0.04, y1 - y0, w - 0.004, 0.007),
          "painted",
          COLOUR.cream,
          put(s * H.half, (y0 + y1) / 2, z0 + w * (i + 0.5)),
        );
    };
    side(H.back, H.front, H.foot, H.sill);
    side(H.back, H.front, H.head, H.top);
    side(H.back, -3.25, H.sill, H.head);
    side(-2.55, H.front, H.sill, H.head);
    thing(slab(0.08, 0.05, 0.8, 0.008), "wood", COLOUR.oak, put(s * H.half, 2.26, -2.9));
    thing(slab(0.08, 0.05, 0.8, 0.008), "wood", COLOUR.oak, put(s * H.half, 3.02, -2.9));
  }
  thing(
    slab(2.5, 2.35, 0.05),
    "painted",
    COLOUR.pine.map((c) => c * 0.8),
    put(0, 2.15, H.back),
  );
  thing(slab(2.5, 0.04, 2.4), "wood", COLOUR.pine, put(0, 3.3, -3.4));
  thing(slab(2.5, 0.05, 2.4), "wood", COLOUR.oak, put(0, 1.3, -3.4));
  thing(slab(3.0, 0.1, 3.05, 0.03), "painted", ship.trim, put(0, 3.42, -3.25));
  thing(slab(3.04, 0.035, 0.05, 0.01), "wood", COLOUR.oak, put(0, 3.36, -1.74));
  // Inside: the wheel, a shelf with charts, the lamp over it, an oilskin on its hook
  const wheel = [0, 2.42, -2.72];
  thing(ring(0.33, 0.022), "wood", COLOUR.oak, put(...wheel));
  thing(ring(0.2, 0.01), "brass", [1, 1, 1], put(...wheel));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    thing(
      spun("0 0, 0.013 0.02, 0.017 0.15, 0.012 0.33, 0.019 0.39, 0.012 0.45, 0 0.46", 12),
      "wood",
      COLOUR.oak,
      put(...wheel).multiply(new Matrix4().makeRotationZ(a)),
    );
  }
  thing(slab(2.2, 0.04, 0.5), "wood", COLOUR.oak, put(0, 2.16, -4.3));
  for (let k = 0; k < 5; k++)
    thing(
      drum(0.028, 0.028, some(0.45, 0.7), 14),
      "paper",
      [0.7, 0.62, 0.48],
      put(-0.7 + k * 0.09, 2.21 + (k % 2) * 0.05, -4.3, 0.2, 0, Math.PI / 2),
    );
  for (let k = 0; k < 9; k++)
    thing(
      slab(some(0.03, 0.06), some(0.2, 0.28), 0.18, 0.004),
      "cloth",
      [
        [0.25, 0.05, 0.035],
        [0.06, 0.1, 0.16],
        [0.2, 0.15, 0.06],
        [0.07, 0.12, 0.08],
      ][k % 4],
      put(0.25 + k * 0.062, 2.31, -4.35, 0, 0, k === 8 ? 0.2 : 0),
    );
  thing(
    spun("0.02 0.9, 0.07 0.86, 0.17 0.72, 0.2 0.3, 0.24 0, 0.22 0", 20),
    "cloth",
    [0.52, 0.33, 0.05],
    put(0.95, 1.95, -4.45),
  );
  const cabin = V(0.05, 2.98, -3.35);
  thing(
    spun("0.02 0.1, 0.05 0.09, 0.17 0.0, 0.165 0.0, 0.045 0.08", 32),
    "brass",
    [1, 1, 1],
    put(cabin.x, cabin.y + 0.02, cabin.z),
  );
  thing(drum(0.006, 0.006, 0.24, 8), "iron", COLOUR.iron, put(cabin.x, 3.2, cabin.z));
  // So strong that its amber edge is white too: this near, a round lamp with a clear edge looks like a plate
  all.add(ball(0.045, 40), "bulb", { matrix: put(cabin.x, cabin.y, cabin.z), colour: WARM.map((c) => c * 250) });
  lamps.push({ p: place(cabin), r: 0.05, light: WARM.map((c) => c * 5.2) });
}
