/** The desk below the window, and what the keeper left on it: an oil lamp that burns, ink and a pen, a mug, older logbooks. */
import { at, ball, curve, drum, ring, slab, spun, wire } from "../shapes.mjs";
import { COLOUR, V } from "../ship/tools.mjs";

const BRASS = [1, 1, 1];
export const TOP = 0.78;

export function desk({ put, thing, varied }) {
  const oak = (a, b) => varied(COLOUR.oak, a, b);
  for (let k = 0; k < 5; k++)
    thing(slab(1.9, 0.036, 0.151, 0.007), "desk", oak(0.9, 1.15), put(0, TOP - 0.018, -1.71 + k * 0.153));
  thing(slab(1.94, 0.05, 0.024, 0.01), "desk", oak(0.8, 0.9), put(0, TOP - 0.02, -1.015));
  thing(slab(1.8, 0.14, 0.03, 0.006), "desk", oak(0.7, 0.8), put(0, TOP - 0.11, -1.05));
  for (const x of [-0.55, 0, 0.55]) {
    thing(slab(0.5, 0.11, 0.022, 0.008), "desk", oak(0.9, 1.1), put(x, TOP - 0.11, -1.032));
    thing(ball(0.014, 20), "brass", BRASS, put(x, TOP - 0.11, -1.008));
  }
  for (const [x, z] of [
    [-0.88, -1.08],
    [0.88, -1.08],
    [-0.88, -1.7],
    [0.88, -1.7],
  ])
    thing(slab(0.06, TOP - 0.03, 0.06, 0.01), "desk", oak(0.7, 0.8), put(x, (TOP - 0.03) / 2, z));
}

/** An oil lamp: brass foot, a round belly for the oil, a wheel for the wick, and a tall clean glass */
export function oilLamp(on, { all, thing, lamp }, strength) {
  thing(
    spun(
      "0 0, 0.075 0, 0.078 0.008, 0.07 0.016, 0.045 0.024, 0.022 0.05, 0.018 0.075, 0.03 0.09, 0.06 0.105, 0.072 0.13, 0.07 0.155, 0.05 0.178, 0.03 0.186, 0.032 0.196, 0.042 0.2, 0.042 0.208, 0.016 0.212, 0 0.222",
      64,
    ),
    "brass",
    BRASS,
    on(0, 0, 0),
  );
  // The crown that holds the glass is low and narrow. A higher one throws a shadow over everything close to the lamp.
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    thing(
      slab(0.004, 0.011, 0.0016, 0.0005),
      "brass",
      BRASS,
      on(Math.cos(a) * 0.041, 0.216, Math.sin(a) * 0.041, -a + Math.PI / 2),
    );
  }
  thing(wire(curve("0.03 0.2 0, 0.06 0.2 0, 0.075 0.2 0", 8), 0.0022, 8, V(0, 0, 1)), "brass", BRASS, on(0, 0, 0));
  thing(drum(0.011, 0.011, 0.004, 20), "brass", BRASS, on(0.077, 0.2, 0, 0, 0, Math.PI / 2));
  // mark 1 is glass without rain on it
  all.add(spun("0.04 0.215, 0.043 0.24, 0.05 0.275, 0.046 0.31, 0.032 0.345, 0.027 0.4, 0.028 0.45", 56), "glass", {
    matrix: on(0, 0, 0),
    mark: 1,
  });
  lamp(spun("0 0.226, 0.009 0.236, 0.0125 0.254, 0.0105 0.28, 0.005 0.308, 0 0.322", 28), on(0, 0, 0), 0, 0.018);
  lamp(ball(0.004, 10), on(0, 0.285, 0), strength, 0.016);
}

/** An inkwell with a pen in it */
export function inkwell(on, { all, thing }) {
  all.add(spun("0.026 0, 0.03 0.006, 0.03 0.03, 0.022 0.038, 0.014 0.042, 0.015 0.05", 40), "glass", {
    matrix: on(0, 0, 0),
    mark: 1,
  });
  thing(spun("0 0.002, 0.026 0.002, 0.026 0.022, 0 0.022", 36), "rubber", [0.01, 0.014, 0.03], on(0, 0, 0));
  thing(ring(0.015, 0.002), "brass", BRASS, on(0, 0.05, 0, 0, Math.PI / 2));
  const pen = on(0.004, 0.012, 0, 0.6, 0, -0.5);
  thing(
    spun("0 0, 0.0012 0.012, 0.003 0.03, 0.0034 0.05, 0.0036 0.12, 0.0026 0.19, 0 0.195", 16),
    "desk",
    [0.05, 0.018, 0.012],
    pen,
  );
  thing(drum(0.0038, 0.0038, 0.014, 16), "brass", BRASS, pen.clone().multiply(at(0, 0.04, 0)));
}

/** An enamel mug, white with a blue rim */
export function mug(on, { thing }) {
  thing(
    spun(
      "0 0.004, 0.038 0.004, 0.042 0.01, 0.043 0.086, 0.0455 0.09, 0.043 0.0905, 0.0405 0.086, 0.039 0.012, 0 0.01",
      48,
    ),
    "painted",
    [0.56, 0.55, 0.5],
    on(0, 0, 0),
  );
  thing(ring(0.0437, 0.0018), "painted", [0.03, 0.05, 0.13], on(0, 0.0895, 0, 0, Math.PI / 2));
  thing(drum(0.04, 0.04, 0.002, 40), "rubber", [0.03, 0.014, 0.006], on(0, 0.07, 0));
  thing(
    wire(curve("0.042 0.072 0, 0.068 0.07 0, 0.072 0.042 0, 0.043 0.026 0", 24), 0.0045, 10, V(0, 0, 1)),
    "painted",
    [0.56, 0.55, 0.5],
    on(0, 0, 0),
  );
}

/** Older logbooks, lying on each other, each with its back to the reader */
export function olderLogs(on, { thing, varied }, many = 4) {
  const CLOTH = [
    [0.1, 0.028, 0.02],
    [0.03, 0.05, 0.085],
    [0.09, 0.07, 0.03],
    [0.035, 0.06, 0.045],
  ];
  let y = 0;
  for (let k = 0; k < many; k++) {
    const thick = 0.036 + (k % 3) * 0.009,
      book = (a, b, c, ...turn) =>
        on(Math.sin(k * 4) * 0.012, y, Math.cos(k * 3) * 0.008, Math.sin(k * 7) * 0.16).multiply(at(a, b, c, ...turn));
    for (const yy of [0.003, thick - 0.003])
      thing(slab(0.3, 0.006, 0.22, 0.003), "cloth", CLOTH[k % 4], book(0, yy, 0));
    thing(slab(0.3, thick, 0.012, 0.005), "cloth", CLOTH[k % 4], book(0, thick / 2, 0.107));
    thing(
      slab(0.286, thick - 0.011, 0.204, 0.002),
      "paper",
      varied([0.5, 0.42, 0.29], 0.8, 1),
      book(0, thick / 2, -0.004),
    );
    for (const x of [-0.1, 0.1])
      thing(slab(0.006, thick + 0.001, 0.013, 0.003), "brass", BRASS, book(x, thick / 2, 0.1072));
    y += thick;
  }
  return y;
}
