/** What the ship carries. */
import { at, ball, coil, pull, rope, sawn, slab, spun } from "../shapes.mjs";
import { COLOUR, V } from "./tools.mjs";

/** One crate for each thing the project is made with, on the hatch, stacked as a crew would. Gives back where their floor is. */
export function cargo({ all, ship, floor, put, thing, some, varied, chance }) {
  const hatch = { z: 1.15, long: 3.0, wide: 1.9 }, hy = floor(hatch.z);
  for (const s of [1, -1]) thing(slab(0.07, 0.24, hatch.long, 0.012), "painted", ship.trim, put(s * hatch.wide / 2, hy + 0.11, hatch.z)); for (const s of [1, -1]) thing(slab(hatch.wide, 0.24, 0.07, 0.012), "painted", ship.trim, put(0, hy + 0.11, hatch.z + (s * hatch.long) / 2));
  for (let k = 0; k < 11; k++) thing(slab(hatch.wide + 0.08, 0.04, hatch.long / 11 - 0.006, 0.008), "planks", varied(COLOUR.deck, 0.8, 1.15), put(0, hy + 0.245, hatch.z - hatch.long / 2 + (hatch.long / 11) * (k + 0.5)));
  const box = (x, y, z, size, turn, mark) => {
    const t = 0.022, h = size / 2, put2 = (a, b, c, ...r) => put(x, y + h, z, turn).multiply(at(a, b, c, ...r));
    for (const face of [0, 1, 2, 3]) { const f = (face * Math.PI) / 2, side = (a, b, c, ...r) => put(x, y + h, z, turn + f).multiply(at(a, b, c, ...r)), n = 5, w = size / n;
      for (let k = 0; k < n; k++) thing(pull(sawn(w - 0.005, t, 0.004), [V(-h + 0.01, 0, 0), V(h - 0.01, 0, 0)], { up: V(0, 0, 1) }), "crate", varied(COLOUR.pine, 0.75, 1.15), side(0, -h + w * (k + 0.5), h - t / 2 + some(-0.001, 0.001)));
      for (const s of [1, -1]) { thing(slab(0.085, size, t, 0.004), "crate", varied(COLOUR.pine, 0.65, 1), side(s * (h - 0.0425), 0, h + t / 2)); thing(slab(size - 0.175, 0.085, t, 0.004), "crate", varied(COLOUR.pine, 0.65, 1), side(0, s * (h - 0.0425), h + t / 2)); for (let k = 0; k < n; k++) thing(ball(0.0065, 8), "iron", COLOUR.iron, side(s * (h - 0.0425) + some(-0.012, 0.012), -h + w * (k + 0.5), h + t)); }
      if (mark !== undefined) all.add(pull([[-0.21, 0], [0.21, 0]], [V(0, -0.21, 0), V(0, 0.21, 0)], { up: V(0, 0, 1) }), "ink", { matrix: side(0, 0, h + 0.0022), mark, seed: chance() }); }
    for (let k = 0; k < 6; k++) { const w = size / 6; thing(slab(size + 0.02, t, w - 0.005, 0.004), "crate", varied(COLOUR.pine, 0.7, 1.1), put2(0, h + t / 2, -h + w * (k + 0.5))); }
  };
  const S = 0.66, y0 = hy + 0.267;
  for (const [x, y, z, turn, k] of ship.stack(S, y0)) box(x, y, z, S, turn, ship.marks[k] ? k : undefined);
  return { y0, S };
}

/** Coils of rope, and an iron bollard with a line around it */
export function ropes({ ship, floor, put, thing }) {
  for (const [x, z, r, turns, s] of ship.coils) rope(coil(x, floor(z) + 0.004, z, r, turns, 0.017, s), 0.017).forEach((g) => thing(g, "rope", COLOUR.hemp));
  for (const [x, z] of ship.bollards) { thing(slab(0.3, 0.03, 0.24, 0.01), "iron", COLOUR.iron, put(x, floor(z) + 0.018, z)); thing(spun([[0, 0.36], [0.095, 0.355], [0.105, 0.33], [0.095, 0.3], [0.07, 0.27], [0.066, 0.04], [0.085, 0]], 30), "iron", COLOUR.iron, put(x, floor(z) + 0.03, z)); const turnsOf = Array.from({ length: 90 }, (_, i) => V(x + Math.cos(i * 0.28) * 0.085, floor(z) + 0.07 + i * 0.0014, z + Math.sin(i * 0.28) * 0.085)); rope(turnsOf, 0.015).forEach((g) => thing(g, "rope", COLOUR.hemp)); }
}
