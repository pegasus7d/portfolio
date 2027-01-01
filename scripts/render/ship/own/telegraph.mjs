/** IntentFlow: nothing runs until somebody says yes. The handle that gives the order to the engine still points straight up, and the plan of four steps lies beside it. */
import { Matrix4 } from "three";
import { at, ball, curve, drum, ring, slab, spun, wire } from "../../shapes.mjs";
import { COLOUR, V } from "../tools.mjs";

const BRASS = [1, 1, 1];

export function telegraph({ stand, thing, y0, S }) {
  const on = stand(-0.45, y0, 1.35, 0.38, 1.12),
    face = (x, y, z, ...turn) => on(0, 1.02, 0).multiply(at(x, y, z, ...turn));
  thing(
    spun(
      [
        [0, 0.05],
        [0.07, 0.048],
        [0.15, 0.03],
        [0.17, 0.012],
        [0.17, 0],
        [0, 0],
      ],
      56,
    ),
    "brass",
    BRASS,
    on(0, 0, 0),
  );
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    thing(drum(0.011, 0.011, 0.016, 6), "brass", BRASS, on(Math.cos(a) * 0.135, 0.036, Math.sin(a) * 0.135));
  }
  thing(
    spun(
      [
        [0.07, 0.04],
        [0.058, 0.09],
        [0.05, 0.12],
        [0.046, 0.5],
        [0.05, 0.74],
        [0.07, 0.78],
        [0.075, 0.8],
        [0.06, 0.83],
        [0.055, 0.86],
        [0, 0.86],
      ],
      48,
    ),
    "brass",
    BRASS,
    on(0, 0, 0),
  );
  // The round head, its dial with one field for each order, and the handle over it
  thing(drum(0.2, 0.2, 0.17, 72), "brass", BRASS, face(0, 0, 0, 0, Math.PI / 2));
  for (const s of [1, -1]) thing(ring(0.196, 0.014), "brass", BRASS, face(0, 0, s * 0.086));
  thing(drum(0.184, 0.184, 0.006, 64), "painted", [0.66, 0.62, 0.52], face(0, 0, 0.089, 0, Math.PI / 2));
  thing(drum(0.082, 0.082, 0.008, 48), "brass", BRASS, face(0, 0, 0.091, 0, Math.PI / 2));
  const spoke = (turn, wide, colour, from, to) =>
    thing(
      slab(wide, to - from, 0.002, 0.0005),
      "painted",
      colour,
      face(0, 0, 0.0935)
        .multiply(new Matrix4().makeRotationZ(turn))
        .multiply(at(0, (from + to) / 2, 0)),
    );
  for (let k = 0; k < 9; k++) spoke(-2.1 + (k * 4.2) / 8, 0.005, COLOUR.black, 0.086, 0.18);
  // Only the field of "go" is painted
  for (let k = 0; k < 9; k++) spoke(-2.1 + (4.2 / 8) * (1.14 + k * 0.09), 0.012, [0.42, 0.05, 0.03], 0.1, 0.168);
  for (const s of [1, -1]) thing(slab(0.026, 0.3, 0.012, 0.005), "brass", BRASS, face(0, 0.125, s * 0.108));
  thing(slab(0.026, 0.014, 0.23, 0.005), "brass", BRASS, face(0, 0.272, 0));
  thing(
    spun(
      [
        [0.012, 0],
        [0.014, 0.02],
        [0.024, 0.05],
        [0.027, 0.09],
        [0.018, 0.118],
        [0, 0.126],
      ],
      32,
    ),
    "wood",
    COLOUR.oak,
    face(0, 0.275, 0),
  );
  thing(ball(0.026, 24), "brass", BRASS, face(0, 0, 0.11));
  // The plan: four places joined by one line, in this order
  const sheet = stand(0.36, y0 + S + 0.0235, 1.76, -0.2),
    ink = (points, r) => thing(wire(points, r, 5), "rubber", [0.03, 0.05, 0.1], sheet(0, 0.0015, 0));
  thing(slab(0.56, 0.0016, 0.4, 0.0005), "paper", [0.7, 0.64, 0.5], sheet(0, 0, 0));
  ink(
    curve(
      [
        [-0.2, 0, 0.08],
        [-0.07, 0, -0.06],
        [0.07, 0, 0.06],
        [0.2, 0, -0.08],
      ],
      40,
    ),
    0.0018,
  );
  for (const [i, [x, z]] of [
    [-0.2, 0.08],
    [-0.07, -0.06],
    [0.07, 0.06],
    [0.2, -0.08],
  ].entries())
    ink(
      Array.from({ length: 33 }, (_, k) =>
        V(x + Math.cos((k / 32) * Math.PI * 2) * 0.03, 0, z + Math.sin((k / 32) * Math.PI * 2) * 0.03),
      ),
      i === 2 ? 0.0035 : 0.0018,
    );
  for (const [x, z] of [
    [-0.25, -0.17],
    [0.25, 0.17],
  ])
    thing(
      spun(
        [
          [0, 0.03],
          [0.02, 0.028],
          [0.03, 0.015],
          [0.03, 0],
        ],
        32,
      ),
      "brass",
      BRASS,
      sheet(x, 0, z),
    );
}
