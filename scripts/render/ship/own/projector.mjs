/** AI Video Studio: a page of notes becomes a film. The projector is threaded, and beside it lie seven cans, one for each stage. */
import { at, ball, curve, drum, pull, ring, slab, spun, wire } from "../../shapes.mjs";
import { COLOUR, V } from "../tools.mjs";

const BRASS = [1, 1, 1],
  GREEN = [0.05, 0.075, 0.07],
  GREY = [0.3, 0.31, 0.31],
  FILM = [0.05, 0.03, 0.02];

export function projector({ stand, lamp, thing, y0, S }) {
  const on = stand(-0.28, y0 + S + 0.024, 1.72, 0.3, 1.15);
  thing(slab(0.62, 0.035, 0.24, 0.01), "wood", COLOUR.oak, on(0, 0.018, 0));
  thing(slab(0.2, 0.3, 0.15, 0.012), "painted", GREEN, on(0.0, 0.19, 0));
  thing(slab(0.2, 0.24, 0.19, 0.014), "painted", GREEN, on(0.2, 0.17, 0));
  // The house of its lamp: a chimney, and slots that let a little light out
  thing(
    spun(
      [
        [0.045, 0],
        [0.045, 0.09],
        [0.06, 0.095],
        [0.06, 0.11],
        [0.035, 0.125],
        [0, 0.125],
      ],
      32,
    ),
    "iron",
    COLOUR.iron,
    on(0.2, 0.29, 0),
  );
  for (let k = 0; k < 5; k++) lamp(slab(0.1, 0.005, 0.003, 0.001), on(0.2, 0.12 + k * 0.026, 0.0955), 0.04, 0.01);
  // The lens, with light in it
  for (const [x, r, long] of [
    [-0.14, 0.042, 0.1],
    [-0.205, 0.05, 0.06],
    [-0.24, 0.056, 0.022],
  ])
    thing(drum(r, r, long, 40), "brass", BRASS, on(x, 0.2, 0, 0, 0, Math.PI / 2));
  lamp(drum(0.04, 0.04, 0.004, 32), on(-0.253, 0.2, 0, 0, 0, Math.PI / 2), 0.5, 0.03);
  // Two reels: the full one above, the empty one behind, and the film from one to the other
  const reel = (x, y, full) => {
    for (const s of [1, -1]) {
      thing(ring(0.165, 0.005), "painted", GREY, on(x, y, 0.105 + s * 0.014));
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + x * 9;
        thing(
          slab(0.026, 0.14, 0.003, 0.001),
          "painted",
          GREY,
          on(x + Math.cos(a) * 0.095, y + Math.sin(a) * 0.095, 0.105 + s * 0.014, 0, 0, a + Math.PI / 2),
        );
      }
      thing(drum(0.032, 0.032, 0.006, 28), "brass", BRASS, on(x, y, 0.105 + s * 0.016, 0, Math.PI / 2));
    }
    thing(drum(full, full, 0.022, 56), "rubber", FILM, on(x, y, 0.105, 0, Math.PI / 2));
    thing(slab(0.03, 0.03, 0.14, 0.006), "iron", COLOUR.iron, on(x, y, 0.04));
  };
  reel(-0.07, 0.55, 0.14);
  reel(0.25, 0.5, 0.06);
  thing(slab(0.03, 0.26, 0.02, 0.005), "iron", COLOUR.iron, on(-0.05, 0.43, 0.04));
  thing(slab(0.03, 0.2, 0.02, 0.005), "iron", COLOUR.iron, on(0.24, 0.39, 0.04));
  const ribbon = (points) =>
    thing(
      pull(
        [
          [-0.011, -0.0008],
          [0.011, -0.0008],
          [0.011, 0.0008],
          [-0.011, 0.0008],
        ],
        curve(points, 50),
        { up: V(0, 0, 1), turn: () => Math.PI / 2 },
      ),
      "rubber",
      FILM,
      on(0, 0, 0.105),
    );
  ribbon([
    [-0.21, 0.55, 0],
    [-0.2, 0.42, 0],
    [-0.1, 0.33, 0],
    [-0.085, 0.2, 0],
    [-0.04, 0.1, 0],
  ]);
  ribbon([
    [-0.04, 0.1, 0],
    [0.06, 0.07, 0],
    [0.16, 0.2, 0],
    [0.19, 0.4, 0],
    [0.2, 0.47, 0],
  ]);
  thing(drum(0.055, 0.055, 0.012, 36), "iron", COLOUR.iron, on(0.03, 0.2, 0.082, 0, Math.PI / 2));
  thing(
    wire(
      curve(
        [
          [0, 0, 0],
          [0.04, 0.02, 0.01],
          [0.07, 0.03, 0.01],
        ],
        12,
      ),
      0.005,
      10,
    ),
    "iron",
    COLOUR.iron,
    on(0.03, 0.2, 0.09),
  );
  thing(ball(0.014, 18), "wood", COLOUR.oak, on(0.1, 0.23, 0.11));
  // Seven cans, each put down by hand
  const cans = stand(0.42, y0 + S + 0.024, 1.5, 0);
  for (let k = 0; k < 7; k++) {
    const y = k * 0.043,
      x = Math.sin(k * 5.1) * 0.014,
      z = Math.cos(k * 3.7) * 0.014,
      can = (...turn) => cans(x, y, z).multiply(at(...turn));
    thing(
      spun(
        [
          [0, 0],
          [0.184, 0],
          [0.19, 0.005],
          [0.19, 0.02],
          [0.196, 0.021],
          [0.196, 0.036],
          [0.19, 0.041],
          [0.16, 0.041],
          [0.155, 0.038],
          [0, 0.038],
        ],
        64,
      ),
      "painted",
      GREY,
      can(0, 0, 0),
    );
    thing(
      slab(0.1, 0.022, 0.002, 0.0006),
      "paper",
      [0.72, 0.66, 0.52],
      can(0.196 * Math.sin(-0.1 * k), 0.022, 0.196 * Math.cos(0.1 * k), -0.1 * k),
    );
  }
}
