/** Every warm light on board. */
import { ball, curve, drum, hang, ring, spun, wire } from "../shapes.mjs";
import { COLOUR, V, WARM } from "./tools.mjs";

/** Storm lanterns: brass, glass and a flame. `stand` is where the crates stand and how big they are. */
export function lanterns({ all, ship, lamps, beam, edge, floor, put, thing }, { y0, S }) {
  const lantern = (x, y, z, size = 1, { hung = false, lit = true } = {}) => {
    const m = (a, b, c, ...r) => put(x + a * size, y + b * size, z + c * size, ...r).scale(V(size, size, size));
    const foot = [
        [0, 0],
        [0.1, 0],
        [0.104, 0.01],
        [0.104, 0.05],
        [0.09, 0.062],
        [0.06, 0.07],
        [0.055, 0.085],
        [0.062, 0.095],
        [0.05, 0.1],
        [0, 0.1],
      ],
      hat = [
        [0.05, 0.26],
        [0.066, 0.265],
        [0.09, 0.285],
        [0.07, 0.315],
        [0.04, 0.325],
        [0.044, 0.345],
        [0.02, 0.36],
        [0, 0.362],
      ];
    for (const outline of [foot, hat]) thing(spun(outline, 40), "brass", [1, 1, 1], m(0, 0, 0));
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      thing(
        wire(
          curve(
            [
              [Math.cos(a) * 0.088, 0.05, Math.sin(a) * 0.088],
              [Math.cos(a) * 0.1, 0.17, Math.sin(a) * 0.1],
              [Math.cos(a) * 0.082, 0.285, Math.sin(a) * 0.082],
            ],
            14,
          ),
          0.0042,
          8,
          V(Math.sin(a), 0, -Math.cos(a)),
        ),
        "brass",
        [1, 1, 1],
        m(0, 0, 0),
      );
    }
    for (const h of [0.14, 0.215]) thing(ring(0.094, 0.0032), "brass", [1, 1, 1], m(0, h, 0, 0, Math.PI / 2));
    all.add(
      spun(
        [
          [0.05, 0.1],
          [0.068, 0.13],
          [0.078, 0.18],
          [0.068, 0.23],
          [0.052, 0.262],
        ],
        40,
      ),
      "glass",
      { matrix: m(0, 0, 0) },
    );
    thing(
      wire(
        curve(
          [
            [-0.095, 0.27, 0],
            [-0.11, 0.38, 0],
            [0, hung ? 0.47 : 0.45, 0],
            [0.11, 0.38, 0],
            [0.095, 0.27, 0],
          ],
          30,
        ),
        0.0035,
        8,
        V(0, 0, 1),
      ),
      "iron",
      COLOUR.iron,
      m(0, 0, 0),
    );
    if (!lit) return;
    all.add(
      spun(
        [
          [0, 0.112],
          [0.011, 0.122],
          [0.0145, 0.14],
          [0.01, 0.166],
          [0.004, 0.19],
          [0, 0.2],
        ],
        16,
      ),
      "bulb",
      { matrix: m(0, 0, 0), colour: WARM.map((c, k) => c * [70, 78, 70][k]) },
    );
    lamps.push({
      p: V(0, 0.148, 0).applyMatrix4(m(0, 0, 0)),
      r: 0.018 * size,
      light: WARM.map((c) => c * ship.lantern),
    });
  };
  for (const l of ship.lanterns) lantern(...l(floor, edge, beam, y0, S));
}

/** A small lamp in a cage under the roof of the wheelhouse. It stands opposite the eye, so the wet deck in between shines. */
export function overDeck({ lamp, stand, thing }) {
  const on = stand(-1.02, 3.1, -2.14);
  thing(drum(0.055, 0.06, 0.04, 28), "brass", [1, 1, 1], on(0, 0, 0, 0, Math.PI / 2));
  lamp(ball(0.036, 24), on(0, 0, 0.06), 2.6, 0.036);
  for (const turn of [0, Math.PI / 2])
    thing(
      wire(
        curve(
          [
            [-0.052, 0, 0.01],
            [-0.05, 0, 0.08],
            [0, 0, 0.115],
            [0.05, 0, 0.08],
            [0.052, 0, 0.01],
          ],
          24,
        ),
        0.003,
        8,
        V(0, 1, 0),
      ),
      "brass",
      [1, 1, 1],
      on(0, 0, 0, 0, 0, turn),
    );
}

/** The outline of a bulb, from its socket down, as a smooth curve */
const BULB = spun(
  curve(
    [
      [0.013, 0, 0],
      [0.018, -0.014, 0],
      [0.028, -0.034, 0],
      [0.031, -0.05, 0],
      [0.025, -0.067, 0],
      [0.012, -0.077, 0],
      [0, -0.079, 0],
    ],
    26,
  ).map((p) => [Math.max(0, p.x), p.y]),
  40,
);

/** What this project is: many lights, all joined to one. Cables run from the mast to every side of the ship. */
export function strings({ all, ship, lamps, beam, edge, put, place, thing }) {
  for (const [to, sag, n] of ship.strings(edge, beam)) {
    const points = hang(V(0, 6.32, -1.75), V(...to), sag, 60);
    thing(wire(points, 0.0055, 6), "rubber", COLOUR.black);
    for (let k = 1; k < n; k++) {
      const p = points[Math.round((k / n) * 60)];
      thing(drum(0.014, 0.017, 0.05, 14), "rubber", COLOUR.black, put(p.x, p.y - 0.024, p.z));
      all.add(BULB, "bulb", { matrix: put(p.x, p.y - 0.048, p.z), colour: WARM.map((c) => c * 26) });
      lamps.push({ p: place(V(p.x, p.y - 0.09, p.z)), r: 0.03, light: WARM.map((c) => c * ship.string) });
    }
  }
  all.add(ball(0.11, 24), "bulb", { matrix: put(0, 6.62, -1.75), colour: [60, 44, 26] });
  lamps.push({ p: place(V(0, 6.62, -1.75)), r: 0.11, light: [5.5, 3.7, 1.9] });
}
