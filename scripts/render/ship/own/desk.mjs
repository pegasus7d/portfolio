/** AI Workspace: ask in plain English, and nothing is done before a person has read it. A tube to speak into, and an open book with a stamp. */
import { at, curve, drum, pull, rope, slab, spun, wire } from "../../shapes.mjs";
import { COLOUR, V } from "../tools.mjs";

const BRASS = [1, 1, 1];

export function desk({ stand, thing, floor, y0, S }) {
  // The speaking tube: up from the deck, and a wide mouth turned to whoever wants to ask
  const tube = stand(-1.02, floor(2.3), 2.3, 0.75),
    neck = curve(
      [
        [0, 0, 0],
        [0, 0.6, 0],
        [0, 1.15, 0],
        [0, 1.42, 0.03],
        [0, 1.52, 0.14],
        [0, 1.53, 0.2],
      ],
      60,
    );
  thing(wire(neck, 0.032, 24, V(1, 0, 0)), "brass", BRASS, tube(0, 0, 0));
  thing(
    spun(
      [
        [0.03, 0],
        [0.036, 0.05],
        [0.055, 0.11],
        [0.1, 0.17],
        [0.155, 0.2],
        [0.162, 0.198],
        [0.158, 0.19],
        [0.1, 0.155],
        [0.05, 0.1],
        [0.026, 0.04],
        [0, 0.03],
      ],
      56,
    ),
    "brass",
    BRASS,
    tube(0, 1.53, 0.17, 0, Math.PI / 2),
  );
  thing(
    spun(
      [
        [0, 0.05],
        [0.05, 0.045],
        [0.1, 0.02],
        [0.11, 0],
        [0, 0],
      ],
      40,
    ),
    "brass",
    BRASS,
    tube(0, 0, 0),
  );
  for (const y of [0.35, 0.95, 1.3]) thing(drum(0.041, 0.041, 0.035, 32), "brass", BRASS, tube(0, y, 0));
  // Its stopper hangs on a cord
  thing(
    spun(
      [
        [0, 0],
        [0.022, 0.005],
        [0.028, 0.04],
        [0.04, 0.045],
        [0.04, 0.06],
        [0, 0.065],
      ],
      24,
    ),
    "wood",
    COLOUR.oak,
    tube(0.17, 1.1, 0.03),
  );
  rope([V(0.04, 1.3, 0), V(0.1, 1.2, 0.02), V(0.16, 1.24, 0.03), V(0.17, 1.165, 0.03)], 0.004, { sides: 5 }).forEach(
    (g) => thing(g, "rope", COLOUR.hemp, tube(0, 0, 0)),
  );
  // The book: two thick halves that bend down into the middle, with lines of writing
  const book = stand(-0.3, y0 + S + 0.024, 1.8, 0.16),
    half = (s, lift) =>
      Array.from({ length: 15 }, (_, i) => {
        const t = i / 14;
        return V(s * t * 0.25, lift + 0.03 * Math.sin(Math.min(1, t * 2.4) * Math.PI * 0.5) + 0.006 * (1 - t), 0);
      });
  thing(slab(0.54, 0.008, 0.37, 0.004), "cloth", [0.16, 0.05, 0.03], book(0, 0.005, 0));
  for (const s of [1, -1]) {
    thing(
      pull(
        [
          [-0.17, -0.02],
          [0.17, -0.02],
          [0.17, 0],
          [-0.17, 0],
        ],
        half(s, 0.006),
      ),
      "paper",
      [0.74, 0.68, 0.54],
      book(0, 0, 0),
    );
    for (let k = 0; k < 9; k++) {
      const z = -0.125 + k * 0.029,
        long = s < 0 || k < 6 ? 14 : 0;
      if (long)
        thing(wire(half(s, 0.0068).slice(2, k % 4 === 3 ? 8 : 13), 0.0011, 4), "rubber", COLOUR.black, book(0, 0, z));
    }
  }
  // The stamp waits beside the last line
  const stamp = book(0.34, 0, 0.1);
  thing(drum(0.034, 0.036, 0.02, 32), "brass", BRASS, stamp.clone().multiply(at(0, 0.01, 0)));
  thing(
    spun(
      [
        [0.016, 0],
        [0.012, 0.03],
        [0.014, 0.05],
        [0.026, 0.075],
        [0.024, 0.098],
        [0, 0.108],
      ],
      32,
    ),
    "wood",
    COLOUR.oak,
    stamp.clone().multiply(at(0, 0.02, 0)),
  );
  const pencil = book(0.1, 0.045, 0.06, 0.9);
  thing(
    drum(0.0042, 0.0042, 0.17, 6),
    "painted",
    [0.5, 0.06, 0.03],
    pencil.clone().multiply(at(0, 0, 0, 0, 0, Math.PI / 2)),
  );
}
