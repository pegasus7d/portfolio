/** What hangs on the round wall: a brass ship's clock, and a shelf with the logbooks of other years. Places go around the room, 0 is the window. */
import { Matrix4 } from "three";
import { at, curve, drum, pull, slab, spun, wire } from "../shapes.mjs";
import { COLOUR, V } from "../ship/tools.mjs";

const BRASS = [1, 1, 1];
/** A way to place things on the wall at an angle around the room: x along the wall, y up, z into the room */
const onWall =
  (put, around, high) =>
  (x, y, z, ...turn) =>
    put(Math.sin(around) * 1.985, high, -Math.cos(around) * 1.985, -around).multiply(at(x, y, z, ...turn));

/** The clock says ten past two: the deep of the night */
export function clock({ put, thing, all }, around, high) {
  const on = onWall(put, around, high),
    hand = (turn, long, wide) =>
      thing(
        slab(wide, long, 0.002, 0.0006),
        "painted",
        COLOUR.black,
        on(0, 0, 0.0505)
          .multiply(new Matrix4().makeRotationZ(-turn))
          .multiply(at(0, long / 2 - 0.012, 0)),
      );
  thing(drum(0.105, 0.118, 0.045, 64), "brass", BRASS, on(0, 0, 0.022, 0, Math.PI / 2));
  thing(
    spun("0.088 0, 0.09 0.012, 0.099 0.017, 0.108 0.009, 0.108 0", 64),
    "brass",
    BRASS,
    on(0, 0, 0.042, 0, Math.PI / 2),
  );
  thing(drum(0.089, 0.089, 0.003, 56), "paper", [0.72, 0.67, 0.55], on(0, 0, 0.047, 0, Math.PI / 2));
  for (let k = 0; k < 60; k++)
    thing(
      slab(k % 5 ? 0.0012 : 0.003, k % 5 ? 0.005 : 0.014, 0.001, 0.0003),
      "painted",
      COLOUR.black,
      on(0, 0, 0.049)
        .multiply(new Matrix4().makeRotationZ((k / 60) * Math.PI * 2))
        .multiply(at(0, k % 5 ? 0.079 : 0.074, 0)),
    );
  hand(((2 + 10 / 60) / 12) * Math.PI * 2, 0.056, 0.005);
  hand((10 / 60) * Math.PI * 2, 0.08, 0.0032);
  thing(drum(0.005, 0.005, 0.006, 20), "brass", BRASS, on(0, 0, 0.052, 0, Math.PI / 2));
  all.add(spun("0 0.008, 0.05 0.006, 0.088 0", 48), "glass", { matrix: on(0, 0, 0.056, 0, Math.PI / 2), mark: 1 });
}

/** Two boards on iron brackets, full of books with cloth backs, one of them leaning */
export function shelf({ put, thing, varied, some, chance }, around, high) {
  const on = onWall(put, around, high),
    CLOTH = [
      [0.13, 0.03, 0.022],
      [0.035, 0.055, 0.09],
      [0.11, 0.085, 0.035],
      [0.04, 0.07, 0.05],
      [0.07, 0.045, 0.03],
    ];
  for (const level of [0, 0.34]) {
    thing(slab(0.98, 0.026, 0.19, 0.006), "desk", varied(COLOUR.oak, 0.8, 1), on(0, level, 0.14));
    for (const x of [-0.38, 0.38])
      thing(
        wire(
          curve("0 -0.13 0, 0 -0.06 0.03, 0 -0.02 0.09, 0 -0.013 0.18", 16).map((p) => V(x, level + p.y, p.z + 0.04)),
          0.006,
          8,
          V(1, 0, 0),
        ),
        "iron",
        COLOUR.iron,
        on(0, 0, 0),
      );
    let x = -0.46;
    while (x < (level ? 0.18 : 0.36)) {
      const wide = some(0.026, 0.05),
        tall = some(0.2, 0.27),
        colour = CLOTH[Math.floor(chance() * CLOTH.length)];
      thing(
        slab(wide, tall, 0.15, 0.005),
        "cloth",
        varied(colour, 0.7, 1.3),
        on(x + wide / 2, level + 0.013 + tall / 2, 0.145),
      );
      for (const y of [0.22, 0.78])
        thing(
          slab(wide + 0.001, 0.004, 0.151, 0.001),
          "brass",
          BRASS,
          on(x + wide / 2, level + 0.013 + tall * y, 0.1455),
        );
      x += wide + 0.002;
    }
    if (!level) thing(slab(0.034, 0.24, 0.15, 0.005), "cloth", CLOTH[0], on(x + 0.05, 0.13, 0.145, 0, 0, 0.28));
  }
  // Rolled charts beside the books on the upper board
  for (const [x, y] of [
    [0.27, 0.038],
    [0.335, 0.038],
    [0.3, 0.092],
  ])
    thing(
      pull(
        Array.from({ length: 20 }, (_, i) => [
          Math.cos((i / 20) * Math.PI * 2) * 0.03,
          Math.sin((i / 20) * Math.PI * 2) * 0.03,
        ]),
        [V(0, 0, 0.03), V(0, 0, 0.3)],
        { soft: true },
      ),
      "paper",
      [0.55, 0.46, 0.32],
      on(x, 0.34 + y, 0),
    );
}
