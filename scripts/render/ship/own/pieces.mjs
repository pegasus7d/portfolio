/** Distributed Encode: a video cut into equal pieces, standing in a line, and five places to work on them. Only as many lamps burn as the line needs. */
import { at, pull, sawn, slab, wire, curve } from "../../shapes.mjs";
import { COLOUR, V } from "../tools.mjs";

export function pieces({ stand, thing, varied, y0 }) {
  const on = stand(-0.3, y0, 1.3, -0.06);
  // The bench of the five lamps
  for (let k = 0; k < 2; k++)
    thing(
      pull(sawn(0.125, 0.035, 0.006), [V(-0.84, 0, 0), V(0.84, 0, 0)]),
      "wood",
      varied(COLOUR.oak, 0.85, 1.2),
      on(0, 0.56, -0.065 + k * 0.13),
    );
  for (const x of [-0.7, 0.7]) {
    thing(slab(0.05, 0.54, 0.22, 0.008), "wood", COLOUR.oak, on(x, 0.27, 0));
    thing(
      wire(
        curve(
          [
            [0, 0, 0],
            [-Math.sign(x) * 0.09, 0.09, 0],
            [-Math.sign(x) * 0.18, 0.18, 0],
          ],
          10,
        ),
        0.009,
        10,
        V(0, 0, 1),
      ),
      "iron",
      COLOUR.iron,
      on(x, 0.36, 0),
    );
  }
  // The pieces wait before it, all of one size
  for (let k = 0; k < 7; k++) {
    const box = (x, y, z, ...turn) =>
      on(-0.72 + k * 0.25, 0, 0.44 + k * 0.01, Math.sin(k * 7) * 0.07).multiply(at(x, y, z, ...turn));
    thing(slab(0.215, 0.27, 0.27, 0.006), "crate", varied(COLOUR.pine, 0.7, 1.1), box(0, 0.135, 0));
    for (const y of [0.05, 0.22]) thing(slab(0.22, 0.03, 0.275, 0.004), "iron", COLOUR.iron, box(0, y, 0));
  }
}
