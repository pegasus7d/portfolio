/** The wheelhouse, from outside and from inside. */
import { Matrix4 } from "three";
import { at, ball, curve, drum, pull, ring, rope, sawn, slab, spun, wire } from "../shapes.mjs";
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
    if (ship.room) {
      // Seen from inside: dark boards from floor to ceiling, with the keeper's things on them
      for (let k = 0; k < 20; k++) {
        const z = H.back + 0.06 + k * 0.12;
        thing(
          slab(0.03, H.top - H.foot, 0.117, 0.006),
          "wood",
          varied(COLOUR.oak, 0.42, 0.62),
          put(s * (H.half - 0.03), (H.foot + H.top) / 2, z, 0),
        );
      }
      thing(
        pull(sawn(0.05, 0.09, 0.012), [V(s * (H.half - 0.06), 3.2, H.back), V(s * (H.half - 0.06), 3.2, H.front)]),
        "wood",
        COLOUR.oak,
      );
      continue;
    }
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
  const wheel = ship.room ? [0.1, 1.98, -2.98] : [0, 2.42, -2.72];
  thing(ring(0.33, 0.022), "wood", COLOUR.oak, put(...wheel));
  thing(ring(0.2, 0.01), "brass", [1, 1, 1], put(...wheel));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    thing(
      spun(
        [
          [0, 0],
          [0.013, 0.02],
          [0.017, 0.15],
          [0.012, 0.33],
          [0.019, 0.39],
          [0.012, 0.45],
          [0, 0.46],
        ],
        12,
      ),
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
    spun(
      [
        [0.02, 0.9],
        [0.07, 0.86],
        [0.17, 0.72],
        [0.2, 0.3],
        [0.24, 0],
        [0.22, 0],
      ],
      20,
    ),
    "cloth",
    [0.52, 0.33, 0.05],
    put(0.95, 1.95, -4.45),
  );
  const cabin = V(...(ship.room?.lamp ?? [0.05, 2.98, -3.35]));
  thing(
    spun(
      [
        [0.02, 0.1],
        [0.05, 0.09],
        [0.17, 0.0],
        [0.165, 0.0],
        [0.045, 0.08],
      ],
      32,
    ),
    "brass",
    [1, 1, 1],
    put(cabin.x, cabin.y + 0.02, cabin.z),
  );
  thing(drum(0.006, 0.006, 0.24, 8), "iron", COLOUR.iron, put(cabin.x, 3.2, cabin.z));
  // So strong that its amber edge is white too: this near, a round lamp with a clear edge looks like a plate
  all.add(ball(0.045, 40), "bulb", { matrix: put(cabin.x, cabin.y, cabin.z), colour: WARM.map((c) => c * 250) });
  lamps.push({ p: place(cabin), r: 0.05, light: WARM.map((c) => c * 5.2) });
}

/** The chart table below the windows: a chart held open, a compass, a mug and a pencil. Only when the eye is inside. */
export function table({ put, thing, varied }) {
  const ty = 2.06,
    tz = -2.5,
    wood = (w, h, d, x, y, z, ...r) =>
      thing(slab(w, h, d, 0.006), "wood", varied(COLOUR.oak, 0.85, 1.15), put(x, y, z, ...r));
  for (let k = 0; k < 4; k++) wood(2.38, 0.035, 0.128, 0, ty - 0.018, tz - 0.2 + k * 0.131);
  wood(2.38, 0.05, 0.022, 0, ty + 0.004, tz - 0.275);
  wood(2.38, 0.22, 0.03, 0, ty - 0.15, tz - 0.24);
  for (const x of [-0.6, 0.6]) thing(ball(0.016, 16), "brass", [1, 1, 1], put(x, ty - 0.14, tz - 0.268));
  thing(slab(0.78, 0.0016, 0.42, 0.0005), "paper", [0.6, 0.53, 0.4], put(-0.32, ty + 0.002, tz - 0.02, 0.09));
  thing(slab(0.5, 0.0016, 0.34, 0.0005), "paper", [0.66, 0.6, 0.48], put(0.02, ty + 0.0042, tz - 0.06, -0.2));
  // The chart's own lines: the coast, depths, and a course from the harbour to the light
  const inked = (points, r, c = [0.03, 0.05, 0.09]) =>
    thing(wire(points, r, 5), "rubber", c, put(-0.32, ty + 0.0032, tz - 0.02, 0.09));
  for (let k = 0; k < 6; k++) {
    const r0 = 0.045 + k * 0.021;
    inked(
      Array.from({ length: 49 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2,
          r = r0 * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 7 + k * 0.4));
        return V(-0.15 + Math.cos(a) * r * 1.3, 0, 0.02 + Math.sin(a) * r * 0.85);
      }),
      k ? 0.00045 : 0.0009,
    );
  }
  for (let k = -3; k <= 3; k++) {
    inked([V(k * 0.1, 0, -0.19), V(k * 0.1, 0, 0.19)], 0.0003);
    if (Math.abs(k) < 3) inked([V(-0.36, 0, k * 0.075), V(0.36, 0, k * 0.075)], 0.0003);
  }
  inked(
    curve(
      [
        [0.3, 0.0005, -0.12],
        [0.15, 0.0005, -0.05],
        [0.02, 0.0005, 0.0],
        [-0.08, 0.0005, 0.02],
      ],
      30,
    ),
    0.0011,
    [0.35, 0.03, 0.02],
  );
  const pencil = put(-0.05, ty + 0.011, tz + 0.06, 1.1);
  thing(
    drum(0.0042, 0.0042, 0.16, 6),
    "painted",
    [0.5, 0.06, 0.03],
    pencil.clone().multiply(at(0, 0, 0, 0, 0, Math.PI / 2)),
  );
  thing(
    drum(0.0005, 0.0042, 0.02, 6),
    "wood",
    COLOUR.pine,
    pencil.clone().multiply(at(-0.09, 0, 0, 0, 0, Math.PI / 2)),
  );
  // The compass in its box
  wood(0.24, 0.1, 0.24, 0.42, ty + 0.05, tz + 0.02, 0.3);
  const dial = put(0.42, ty + 0.1, tz + 0.02, 0.3);
  thing(
    spun(
      [
        [0.072, 0.03],
        [0.09, 0.03],
        [0.098, 0.018],
        [0.098, 0],
      ],
      48,
    ),
    "brass",
    [1, 1, 1],
    dial,
  );
  thing(drum(0.076, 0.076, 0.012, 48), "paper", [0.72, 0.68, 0.58], dial);
  for (let k = 0; k < 32; k++) {
    const a = (k / 32) * Math.PI * 2,
      l = k % 8 ? (k % 4 ? 0.008 : 0.014) : 0.026;
    thing(
      slab(0.0016, 0.001, l, 0.0002),
      "rubber",
      COLOUR.black,
      dial
        .clone()
        .multiply(new Matrix4().makeRotationY(a))
        .multiply(at(0, 0.0067, 0.068 - l / 2)),
    );
  }
  thing(
    pull(
      [
        [-0.006, 0],
        [0.006, 0],
        [0, 0.002],
      ],
      [V(0, 0.011, 0), V(0, 0.011, 0.055)],
    ),
    "painted",
    [0.5, 0.04, 0.02],
    dial,
  );
  thing(
    pull(
      [
        [-0.006, 0],
        [0.006, 0],
        [0, 0.002],
      ],
      [V(0, 0.011, 0), V(0, 0.011, -0.055)],
    ),
    "iron",
    COLOUR.iron,
    dial,
  );
  // An enamel mug, chipped at the rim
  const mug = put(-0.86, ty, tz + 0.03, 0.7);
  thing(
    spun(
      [
        [0, 0.004],
        [0.036, 0.004],
        [0.04, 0.01],
        [0.041, 0.084],
        [0.0435, 0.088],
        [0.041, 0.0885],
        [0.0385, 0.084],
        [0.037, 0.012],
        [0, 0.01],
      ],
      48,
    ),
    "painted",
    [0.62, 0.62, 0.58],
    mug,
  );
  thing(
    wire(
      curve(
        [
          [0.04, 0.07, 0],
          [0.066, 0.068, 0],
          [0.07, 0.04, 0],
          [0.041, 0.024, 0],
        ],
        20,
      ),
      0.0042,
      8,
      V(0, 0, 1),
    ),
    "painted",
    [0.05, 0.08, 0.16],
    mug,
  );
}
