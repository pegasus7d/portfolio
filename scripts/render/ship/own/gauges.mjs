/** Usage Insights: one board with ten brass gauges. Ten customers can read on it what their AI costs, how fast it is and what fails. */
import { Matrix4 } from "three";
import { at, curve, drum, pull, slab, spun, wire } from "../../shapes.mjs";
import { COLOUR, V } from "../tools.mjs";

const BRASS = [1, 1, 1],
  ACROSS = 5,
  DOWN = 2,
  APART = 0.262;

export function gauges({ stand, thing, varied, y0 }) {
  const on = stand(-0.2, y0 + 0.14, 1.7, -0.1),
    lean = (x, y, z, ...turn) =>
      on(0, 0, 0)
        .multiply(at(0, 0, 0, 0, -0.13))
        .multiply(at(x, y, z, ...turn));
  thing(slab(1.5, 0.14, 0.34, 0.012), "wood", COLOUR.oak, on(0, -0.07, -0.06));
  for (let k = 0; k < 6; k++)
    thing(slab(1.46, 0.117, 0.035, 0.006), "wood", varied(COLOUR.oak, 0.8, 1.2), lean(0, 0.2 + k * 0.12, 0));
  for (const s of [1, -1]) {
    thing(slab(0.07, 0.95, 0.06, 0.01), "wood", COLOUR.oak, lean(s * 0.68, 0.46, -0.045));
    thing(slab(0.07, 0.06, 0.5, 0.01), "wood", COLOUR.oak, on(s * 0.68, 0.03, -0.1));
  }
  for (let k = 0; k < ACROSS * DOWN; k++) {
    const x = ((k % ACROSS) - (ACROSS - 1) / 2) * APART,
      y = 0.65 - Math.floor(k / ACROSS) * 0.3,
      dial = (a, b, c, ...turn) => lean(x, y, 0.018).multiply(at(a, b, c, ...turn));
    thing(drum(0.108, 0.114, 0.05, 48), "brass", BRASS, dial(0, 0, 0.025, 0, Math.PI / 2));
    thing(
      spun(
        [
          [0.094, 0],
          [0.097, 0.014],
          [0.106, 0.018],
          [0.114, 0.01],
          [0.114, 0],
        ],
        56,
      ),
      "brass",
      BRASS,
      dial(0, 0, 0.05, 0, Math.PI / 2),
    );
    thing(drum(0.095, 0.095, 0.004, 48), "paper", [0.8, 0.77, 0.68], dial(0, 0, 0.052, 0, Math.PI / 2));
    // Marks from the lower left over the top to the lower right, and a hand that stands somewhere else on each
    const turnTo = (share) => 2.3 - share * 4.6,
      mark = (share, from, to, wide, colour) =>
        thing(
          slab(wide, to - from, 0.002, 0.0004),
          "painted",
          colour,
          dial(0, 0, 0.0555)
            .multiply(new Matrix4().makeRotationZ(turnTo(share)))
            .multiply(at(0, (from + to) / 2, 0)),
        );
    for (let m = 0; m <= 20; m++)
      mark(m / 20, m % 5 ? 0.074 : 0.064, 0.086, m % 5 ? 0.0018 : 0.0036, m > 16 ? [0.5, 0.05, 0.03] : COLOUR.black);
    const share = [0.34, 0.62, 0.22, 0.47, 0.71, 0.55, 0.16, 0.4, 0.82, 0.29][k];
    thing(
      pull(
        [
          [-0.005, 0],
          [0.005, 0],
          [0, 0.003],
        ],
        [V(0, -0.022, 0), V(0, 0.072, 0)],
        { up: V(0, 0, 1) },
      ),
      "painted",
      COLOUR.black,
      dial(0, 0, 0.061).multiply(new Matrix4().makeRotationZ(turnTo(share))),
    );
    thing(drum(0.01, 0.01, 0.012, 20), "brass", BRASS, dial(0, 0, 0.063, 0, Math.PI / 2));
    // Its own pipe, and all of them end in one
    thing(
      wire(
        curve(
          [
            [x, y - 0.11, 0.03],
            [x, y - 0.15, 0.03],
            [x * 0.96, 0.17, 0.03],
            [x * 0.9, 0.1, 0.03],
          ],
          24,
        ),
        0.008,
        10,
        V(0, 0, 1),
      ),
      "brass",
      BRASS,
      lean(k < ACROSS ? 0.014 : -0.014, 0, 0),
    );
  }
  thing(drum(0.022, 0.022, 1.2, 20), "brass", BRASS, lean(0, 0.09, 0.03, 0, 0, Math.PI / 2));
}
