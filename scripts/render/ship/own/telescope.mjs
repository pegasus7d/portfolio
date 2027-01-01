/** Command Center: everything is in view from one place, and nothing is sent without a click. A telescope on its legs, and a signal lamp with its shutter closed. */
import { at, between, curve, drum, ring, slab, spun, wire } from "../../shapes.mjs";
import { COLOUR, V } from "../tools.mjs";

const BRASS = [1, 1, 1];

export function telescope({ stand, lamp, thing, y0, S }) {
  const on = stand(-0.45, y0, 2.05, 0),
    head = V(0, 1.12, 0),
    leg = (from, to, wide) =>
      thing(slab(wide, from.distanceTo(to), 0.022, 0.005), "wood", COLOUR.oak, on(0, 0, 0).multiply(between(from, to)));
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.52,
      foot = V(Math.cos(a) * 0.42, 0.01, Math.sin(a) * 0.42),
      knee = head.clone().lerp(foot, 0.55);
    leg(head.clone().setY(1.08), knee, 0.05);
    leg(knee.clone().lerp(head, 0.15), foot, 0.034);
    thing(drum(0.014, 0.014, 0.05, 16), "brass", BRASS, on(knee.x, knee.y, knee.z, 0, Math.PI / 2));
    thing(
      spun(
        [
          [0, 0],
          [0.01, 0.02],
          [0.018, 0.06],
          [0, 0.06],
        ],
        16,
      ),
      "brass",
      BRASS,
      on(foot.x, 0, foot.z),
    );
  }
  thing(
    spun(
      [
        [0, 1.05],
        [0.06, 1.05],
        [0.07, 1.08],
        [0.045, 1.11],
        [0.025, 1.13],
        [0.025, 1.2],
        [0, 1.2],
      ],
      36,
    ),
    "brass",
    BRASS,
    on(0, 0, 0),
  );
  // It looks past the wheelhouse, up to the lighthouse. Three tubes, one in the other.
  const tube = (x, y, z, ...turn) =>
      on(0, 1.25, 0, 0.5)
        .multiply(at(0, 0, 0, 0, 0.2))
        .multiply(at(x, y, z, ...turn)),
    pipe = (z, long, r) => thing(drum(r, r, long, 44), "brass", BRASS, tube(0, 0, z, 0, Math.PI / 2)),
    band = (z, r, long = 0.03) => thing(drum(r, r, long, 44), "brass", BRASS, tube(0, 0, z, 0, Math.PI / 2));
  thing(drum(0.05, 0.05, 0.42, 44), "cloth", [0.07, 0.03, 0.018], tube(0, 0, -0.16, 0, Math.PI / 2));
  pipe(-0.43, 0.14, 0.049);
  pipe(0.14, 0.22, 0.04);
  pipe(0.31, 0.16, 0.032);
  band(-0.5, 0.061, 0.05);
  band(-0.36, 0.056);
  band(0.05, 0.056, 0.04);
  band(0.25, 0.046);
  band(0.39, 0.038, 0.02);
  thing(
    spun(
      [
        [0.018, 0],
        [0.03, 0.005],
        [0.034, 0.03],
        [0.028, 0.035],
        [0.012, 0.02],
        [0.012, 0],
      ],
      36,
    ),
    "brass",
    BRASS,
    tube(0, 0, 0.4, 0, Math.PI / 2),
  );
  thing(ring(0.055, 0.008), "brass", BRASS, tube(0, 0, 0));
  // The signal lamp on the crates: a drum in a fork, its shutter closed, with light in the gaps
  const signal = stand(0.36, y0 + S + 0.024, 1.5, -0.2, 1.1),
    drumAt = (x, y, z, ...turn) => signal(0, 0.27, 0).multiply(at(x, y, z, ...turn));
  thing(
    spun(
      [
        [0, 0.03],
        [0.09, 0.028],
        [0.12, 0.01],
        [0.12, 0],
        [0, 0],
      ],
      40,
    ),
    "iron",
    COLOUR.iron,
    signal(0, 0, 0),
  );
  thing(
    wire(
      curve(
        [
          [-0.2, 0.27, 0],
          [-0.195, 0.1, 0],
          [-0.1, 0.035, 0],
          [0, 0.028, 0],
          [0.1, 0.035, 0],
          [0.195, 0.1, 0],
          [0.2, 0.27, 0],
        ],
        50,
      ),
      0.011,
      12,
      V(0, 0, 1),
    ),
    "iron",
    COLOUR.iron,
    signal(0, 0, 0),
  );
  thing(drum(0.172, 0.15, 0.24, 64), "painted", [0.06, 0.07, 0.075], drumAt(0, 0, -0.03, 0, Math.PI / 2));
  thing(ring(0.17, 0.012), "brass", BRASS, drumAt(0, 0, 0.09));
  for (const s of [1, -1]) thing(drum(0.02, 0.02, 0.04, 24), "brass", BRASS, drumAt(s * 0.19, 0, 0, 0, 0, Math.PI / 2));
  lamp(drum(0.15, 0.15, 0.002, 48), drumAt(0, 0, 0.0915, 0, Math.PI / 2), 0.9, 0.06);
  for (let k = -3; k <= 3; k++) {
    const y = k * 0.045,
      wide = 2 * Math.sqrt(0.168 ** 2 - y * y);
    thing(slab(wide, 0.0425, 0.004, 0.001), "iron", COLOUR.iron, drumAt(0, y, 0.1, 0, 0.1));
  }
  thing(slab(0.012, 0.3, 0.008, 0.003), "brass", BRASS, drumAt(0.12, 0, 0.108));
}
