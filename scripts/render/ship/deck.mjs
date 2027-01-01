/** What you stand on and lean on. */
import { at, between, curve, drum, hang, pull, ring, rope, sawn, slab, spun, wire } from "../shapes.mjs";
import { COLOUR, V } from "./tools.mjs";

/** Boards laid along the ship, a dark seam between them, and nails at each end */
export function deck({ beam, floor, put, thing, nail, some, varied, chance }) {
  thing(
    pull(
      [
        [-2.1, -0.02],
        [2.1, -0.02],
        [2.1, 0],
        [-2.1, 0],
      ],
      Array.from({ length: 30 }, (_, i) => {
        const z = -5.4 + (i / 29) * 11.1;
        return V(0, floor(z) - 0.012, z);
      }),
    ),
    "tar",
    COLOUR.black,
  );
  const WIDTH = 0.135,
    GAP = 0.008;
  for (let i = -15; i <= 15; i++) {
    const x = i * (WIDTH + GAP);
    let z = -5.45 + some(0, 1.6);
    const ends = [-5.45, z];
    while (z < 5.7) {
      z += some(1.7, 2.9);
      ends.push(Math.min(z, 5.72));
    }
    for (let k = 0; k + 1 < ends.length; k++) {
      let a = ends[k] + 0.003,
        b = ends[k + 1] - 0.003;
      const fits = (q) => Math.abs(x) + WIDTH / 2 < beam(q) - 0.1;
      while (a < b && !fits(a)) a += 0.03;
      while (b > a && !fits(b)) b -= 0.03;
      if (b - a < 0.12) continue;
      const steps = Math.max(2, Math.ceil((b - a) / 0.22)),
        lift = some(-0.0016, 0.0016),
        local = Array.from({ length: steps + 1 }, (_, s) => {
          const q = a + ((b - a) * s) / steps;
          return V(0, floor(q) + lift, q);
        });
      thing(pull(sawn(WIDTH, 0.03, 0.005), local), "planks", varied(COLOUR.deck, 0.72, 1.2), put(x, -0.012, 0));
      for (const end of [a + 0.045, b - 0.045])
        for (const s of [-0.036, 0.036]) nail(x + s, floor(end) + 0.0045 + lift, end);
      for (let q = a + 0.6; q < b - 0.3; q += 0.62)
        nail(x + (chance() > 0.5 ? 0.03 : -0.03), floor(q) + 0.0045 + lift, q);
    }
  }
}

/** A margin board, ribs, two inner boards, and the heavy rail on top with its cleats */
export function side({ ship, beam, edge, floor, put, thing, varied }) {
  const along = (from, to, n, where) => Array.from({ length: n + 1 }, (_, i) => where(from + ((to - from) * i) / n));
  for (const s of [1, -1]) {
    thing(
      pull(
        sawn(0.2, 0.05, 0.008),
        along(-5.45, 5.92, 70, (z) => V(s * Math.max(0.05, beam(z) - 0.17), floor(z) + 0.012, z)),
      ),
      "wood",
      COLOUR.oak,
    );
    for (let z = -5.2; z < 5.8; z += 0.46) {
      const x = s * (beam(z) - 0.1),
        foot = floor(z),
        head = edge(z);
      thing(
        slab(0.1, head - foot + 0.02, 0.085, 0.006),
        "painted",
        ship.inside,
        put(x, (foot + head) / 2, z, (s * 0.12 * z) / 6),
      );
    }
    for (const [h, w] of [
      [0.28, 0.16],
      [0.72, 0.13],
    ])
      thing(
        pull(
          sawn(0.022, w, 0.004),
          along(-5.45, 5.95, 60, (z) => V(s * (beam(z) - 0.042), floor(z) + (edge(z) - floor(z)) * h, z)),
        ),
        "painted",
        ship.inside,
      );
    const joints = [-5.5, -2.9, -0.4, 2.1, 4.3, 6.02];
    for (let k = 0; k + 1 < joints.length; k++)
      thing(
        pull(
          sawn(0.235, 0.062, 0.016),
          along(joints[k] + 0.002, joints[k + 1] - 0.002, 18, (z) => V(s * (beam(z) - 0.035), edge(z) + 0.035, z)),
        ),
        "wood",
        varied(COLOUR.oak, 0.85, 1.25),
      );
    for (let z = -5.3; z < 5.9; z += 0.46)
      thing(drum(0.013, 0.013, 0.006, 10), "brass", [1, 1, 1], put(s * (beam(z) - 0.035), edge(z) + 0.068, z));
    // Cleats with a rope made fast
    for (const z of [1.1, 3.9]) {
      const x = s * (beam(z) - 0.035),
        y = edge(z) + 0.068,
        e = Math.atan2(beam(z + 0.1) - beam(z - 0.1), 0.2) * s;
      thing(slab(0.045, 0.05, 0.13, 0.012), "iron", COLOUR.iron, put(x, y + 0.025, z, e));
      thing(
        spun(
          [
            [0, -0.16],
            [0.012, -0.155],
            [0.02, -0.1],
            [0.024, 0],
            [0.02, 0.1],
            [0.012, 0.155],
            [0, 0.16],
          ],
          14,
        ),
        "iron",
        COLOUR.iron,
        put(x, y + 0.062, z, e, Math.PI / 2),
      );
      for (let k = 0; k < 4; k++)
        rope(
          along(0, 1, 26, (t) =>
            V(
              x + Math.sin(t * Math.PI * 2) * (0.04 + k * 0.006) * (k % 2 ? 1 : -1),
              y + 0.03 + k * 0.017,
              z + Math.sin(t * Math.PI * 4) * 0.02 + Math.cos(t * Math.PI * 2) * 0.095,
            ),
          ),
          0.0085,
        ).forEach((g) => thing(g, "rope", COLOUR.hemp));
    }
  }
}

/** Mast and boom with their ropes and the hook, and a life ring on the wall */
export function mast({ beam, edge, floor, world, put, thing }) {
  const foot = V(0, floor(-1.55), -1.55),
    head = V(0, 6.5, -1.75),
    tip = V(0.35, 5.0, 2.5);
  thing(
    drum(0.062, 0.098, foot.distanceTo(head), 28),
    "wood",
    COLOUR.pine.map((c) => c * 0.62),
    world.clone().multiply(between(foot, head)),
  );
  for (const y of [1.25, 2.1, 5.2, 6.1])
    thing(drum(0.1 - y * 0.0028, 0.1 - y * 0.0028, 0.05, 24), "iron", COLOUR.iron, put(0, y, -1.55 - (y - 1) * 0.037));
  const heel = V(0, 1.95, -1.48);
  thing(
    drum(0.045, 0.062, heel.distanceTo(tip), 22),
    "wood",
    COLOUR.pine.map((c) => c * 0.62),
    world.clone().multiply(between(heel, tip)),
  );
  const line = (a, b, r, sag = 0) =>
    rope(hang(a, b, sag, 8), r, { sides: 5 }).forEach((g) =>
      thing(
        g,
        "rope",
        COLOUR.hemp.map((c) => c * 0.55),
      ),
    );
  line(head, tip, 0.011);
  line(tip, V(0.35, 3.72, 2.5), 0.011);
  for (const s of [1, -1]) {
    line(head, V(s * (beam(-0.5) - 0.06), edge(-0.5) + 0.05, -0.5), 0.01);
    line(head, V(s * (beam(-2.9) - 0.06), edge(-2.9) + 0.05, -2.9), 0.01);
  }
  const hook = put(0.35, 3.72, 2.5, 0.5);
  thing(slab(0.07, 0.15, 0.05, 0.02), "wood", COLOUR.oak, hook.clone().multiply(at(0, -0.06, 0)));
  thing(drum(0.045, 0.045, 0.062, 24), "iron", COLOUR.iron, hook.clone().multiply(at(0, -0.06, 0, 0, Math.PI / 2)));
  thing(
    wire(
      curve(
        [
          [0, -0.12, 0],
          [0, -0.2, 0],
          [0.015, -0.235, 0],
          [0.055, -0.275, 0],
          [0.045, -0.335, 0],
          [-0.005, -0.352, 0],
          [-0.05, -0.32, 0],
          [-0.056, -0.285, 0],
        ],
        40,
      ),
      0.0115,
      12,
      V(0, 0, 1),
    ),
    "iron",
    COLOUR.iron,
    hook,
  );
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    thing(
      ring(0.26, 0.062, Math.PI / 4 - 0.01),
      "painted",
      k % 2 ? COLOUR.orange : COLOUR.white,
      put(-1.02, 2.0 - 0.22, -2.1, 0, 0, a),
    );
  }
}
