/** Ask Cimba Tests: two right answers can look completely different. On one pan lie brass weights, on the other a bag, and the beam is level. */
import { ball, curve, drum, hang, ring, rope, slab, spun, wire } from "../../shapes.mjs";
import { COLOUR, V } from "../tools.mjs";

const BRASS = [1, 1, 1];

export function scales({ stand, thing, y0, S }) {
  const on = stand(-0.42, y0 + S + 0.023, 1.72, 0.1, 1.2),
    TOP = 0.74,
    ARM = 0.4,
    PAN = 0.17;
  thing(slab(0.52, 0.05, 0.26, 0.012), "wood", COLOUR.oak, on(0, 0.025, 0));
  thing(slab(0.44, 0.03, 0.2, 0.01), "wood", COLOUR.oak, on(0, 0.065, 0));
  thing(
    spun(
      [
        [0.07, 0.08],
        [0.05, 0.1],
        [0.024, 0.14],
        [0.03, 0.2],
        [0.02, 0.24],
        [0.018, 0.55],
        [0.03, 0.6],
        [0.022, 0.64],
        [0.016, 0.72],
        [0.022, 0.78],
        [0, 0.82],
      ],
      40,
    ),
    "brass",
    BRASS,
    on(0, 0, 0),
  );
  thing(
    wire(
      curve(
        [
          [-ARM, TOP, 0],
          [-0.2, TOP + 0.028, 0],
          [0, TOP + 0.012, 0],
          [0.2, TOP + 0.028, 0],
          [ARM, TOP, 0],
        ],
        60,
      ),
      0.0125,
      16,
      V(0, 0, 1),
    ),
    "brass",
    BRASS,
    on(0, 0, 0.02),
  );
  thing(ring(0.045, 0.006), "brass", BRASS, on(0, TOP, 0.03));
  // The tongue points at the middle of its small scale
  thing(slab(0.006, 0.2, 0.003, 0.001), "iron", COLOUR.iron, on(0, TOP - 0.11, 0.034));
  thing(
    wire(
      Array.from({ length: 21 }, (_, k) => {
        const a = -Math.PI / 2 + (k - 10) * 0.05;
        return V(Math.cos(a) * 0.2, TOP + Math.sin(a) * 0.2, 0);
      }),
      0.004,
      8,
      V(0, 0, 1),
    ),
    "brass",
    BRASS,
    on(0, 0, 0.03),
  );
  for (const s of [1, -1]) {
    const x = s * ARM;
    thing(ring(0.016, 0.004), "brass", BRASS, on(x, TOP - 0.016, 0.02, Math.PI / 2));
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + 0.5;
      thing(
        wire(
          hang(V(x, TOP - 0.03, 0.02), V(x + Math.cos(a) * PAN * 0.95, 0.27, 0.02 + Math.sin(a) * PAN * 0.95), 0, 12),
          0.0028,
          6,
        ),
        "brass",
        BRASS,
        on(0, 0, 0),
      );
    }
    thing(
      spun(
        [
          [0, 0.236],
          [0.09, 0.24],
          [0.15, 0.255],
          [PAN, 0.275],
          [PAN + 0.004, 0.272],
          [0.15, 0.248],
          [0.09, 0.232],
          [0, 0.228],
        ],
        56,
      ),
      "brass",
      BRASS,
      on(x, 0, 0.02),
    );
  }
  for (const [x, z, r] of [
    [-0.065, 0.03, 0.05],
    [0.045, -0.03, 0.04],
    [0.04, 0.07, 0.03],
  ])
    thing(
      spun(
        [
          [0, 0],
          [r, 0.002],
          [r, r * 1.7],
          [r * 0.5, r * 1.85],
          [r * 0.3, r * 2.1],
          [r * 0.5, r * 2.5],
          [0, r * 2.75],
        ],
        36,
      ),
      "brass",
      BRASS,
      on(-ARM + x, 0.243, 0.02 + z),
    );
  thing(
    spun(
      [
        [0, 0],
        [0.09, 0.004],
        [0.118, 0.04],
        [0.112, 0.09],
        [0.07, 0.14],
        [0.034, 0.165],
        [0.03, 0.175],
        [0.05, 0.205],
        [0.058, 0.215],
        [0, 0.2],
      ],
      18,
    ),
    "cloth",
    [0.4, 0.31, 0.19],
    on(ARM, 0.243, 0.02),
  );
  rope(
    Array.from({ length: 30 }, (_, k) =>
      V(ARM + Math.cos(k * 0.45) * 0.036, 0.412 + k * 0.0006, 0.02 + Math.sin(k * 0.45) * 0.036),
    ),
    0.006,
    { sides: 5 },
  ).forEach((g) => thing(g, "rope", COLOUR.hemp, on(0, 0, 0)));
  thing(ball(0.018, 20), "brass", BRASS, on(0, 0.83, 0));
  thing(drum(0.016, 0.016, 0.05, 20), "brass", BRASS, on(0, 0.11, 0.1));
}
