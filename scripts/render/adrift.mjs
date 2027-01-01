/**
 * Lost in the fog before dawn: the small red boat that travels through the home page, and the light of the lighthouse ahead.
 * Measured from the middle of the boat on the water. Its bow points to the lighthouse (+z), x runs to its left side.
 */
import { BoxGeometry, Group } from "three";
import { shared } from "@/components/lighthouse/world/glsl";
import { LAMP_Y, buildIsland } from "@/components/lighthouse/world/island";
import { at, between, curve, drum, hang, pull, ring, rope, sawn, sea, slab, spun, wire } from "./shapes.mjs";
import { lanterns } from "./ship/lights.mjs";
import { COLOUR, V, WARM, atOnce, toolbox } from "./ship/tools.mjs";

/** South-west of the lighthouse, so far out that the island is lost and only its light comes through */
const AWAY = 205,
  /** The boat drifts a little across the way, so its side can be seen */
  TURNED = -0.55,
  RED = [0.52, 0.045, 0.03];

/** Half the width of the hull at a place along it, and how high its edge is there: the shape of the boat on the home page */
const half = (t) => Math.sqrt(Math.max(0.02, 1 - Math.max(0, t) ** 2.4)) * (t < 0 ? 1 - 0.18 * t * t : 1) * 1.1;
const edge = (t) => 0.575 + 0.55 * Math.max(0, t) ** 2;

function hull({ thing, put }) {
  const g = new BoxGeometry(2.2, 1.15, 6.4, 14, 10, 90),
    p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const t = p.getZ(i) / 3.2,
      up = p.getY(i) / 1.15 + 0.5;
    p.setX(i, (p.getX(i) / 1.1) * half(t) * (0.66 + 0.34 * up ** 0.7));
    p.setY(i, p.getY(i) + 0.55 * Math.max(0, t) ** 2 * up);
  }
  g.computeVertexNormals();
  thing(g, "painted", RED, put(0, 0, 0));
  const along = (s, lift, out) =>
    Array.from({ length: 60 }, (_, i) => -1 + (i / 59) * 1.985).map((t) =>
      V(s * (half(t) + out), edge(t) + lift, t * 3.2),
    );
  for (const s of [1, -1]) {
    thing(pull(sawn(0.13, 0.05, 0.014), along(s, 0.03, -0.03)), "wood", COLOUR.oak);
    thing(pull(sawn(0.03, 0.1, 0.008), along(s, -0.13, 0.0)), "painted", COLOUR.cream);
  }
  thing(slab(1.9, 0.05, 0.13, 0.014), "wood", COLOUR.oak, put(0, 0.605, -3.17));
  for (let k = -7; k <= 7; k++) thing(slab(0.118, 0.03, 4.9, 0.006), "planks", COLOUR.deck, put(k * 0.125, 0.6, -0.55));
  // Old tyres over the side, on short ropes, and a line that hangs into the water
  for (const [s, t] of [
    [1, -0.55],
    [1, 0.12],
    [-1, -0.55],
    [-1, 0.12],
  ]) {
    thing(ring(0.2, 0.075), "rubber", COLOUR.black, put(s * (half(t) + 0.03), 0.16, t * 3.2, Math.PI / 2));
    thing(wire([V(s * (half(t) + 0.03), 0.34, t * 3.2), V(s * half(t), 0.62, t * 3.2)], 0.012), "rope", COLOUR.hemp);
  }
  rope(hang(V(-0.7, 0.66, -3.2), V(-1.15, -0.7, -3.5), 0.12, 10), 0.016, { sides: 5 }).forEach((g) =>
    thing(g, "rope", COLOUR.hemp),
  );
}

/** The little wheelhouse: boards, a flat roof, and a window to each side with the light on behind it */
function cabin({ all, thing, put, varied }) {
  const C = { x: 0.65, back: -1.95, front: -0.25, foot: 0.6, head: 1.92 },
    boards = (n, wide, y0, y1, where) => {
      for (let i = 0; i < n; i++)
        thing(
          slab(wide / n - 0.006, y1 - y0, 0.035, 0.006),
          "painted",
          varied(COLOUR.cream, 0.9, 1.05),
          where((i + 0.5) / n - 0.5, (y0 + y1) / 2),
        );
    };
  const sides = [
    [2 * C.x, (u, y) => put(u * 2 * C.x, y, C.back, 0)],
    [2 * C.x, (u, y) => put(u * 2 * C.x, y, C.front, 0)],
    [C.front - C.back, (u, y) => put(C.x, y, (C.front + C.back) / 2 + u * (C.front - C.back), Math.PI / 2)],
    [C.front - C.back, (u, y) => put(-C.x, y, (C.front + C.back) / 2 + u * (C.front - C.back), Math.PI / 2)],
  ];
  for (const [wide, where] of sides) {
    boards(Math.round(wide / 0.13), wide, C.foot, 1.28, where);
    boards(Math.round(wide / 0.13), wide, 1.74, C.head, where);
    for (const u of [-0.5, 0.5])
      thing(slab(0.14, 0.5, 0.05, 0.01), "painted", COLOUR.cream, where(u * (1 - 0.14 / wide), 1.51));
    all.add(slab(wide - 0.24, 0.46, 0.006, 0.001), "glow", {
      matrix: where(0, 1.51).multiply(at(0, 0, 0)),
      colour: [1.5, 0.86, 0.38],
    });
    all.add(slab(wide - 0.2, 0.47, 0.004, 0.001), "glass", { matrix: where(0, 1.51).multiply(at(0, 0, 0.016)) });
    all.add(slab(wide - 0.2, 0.47, 0.004, 0.001), "glass", { matrix: where(0, 1.51).multiply(at(0, 0, -0.016)) });
    thing(slab(0.03, 0.48, 0.05, 0.006), "wood", COLOUR.oak, where(0, 1.51));
    for (const y of [1.28, 1.74]) thing(slab(wide + 0.05, 0.035, 0.075, 0.008), "wood", COLOUR.oak, where(0, y));
  }
  // What stands between the lamp inside and the window at the back: the wheel, and a kettle on the sill. Nobody is there.
  const dark = (shape, x, y, ...turn) => thing(shape, "wood", COLOUR.black, put(x, y, C.back - 0.009, ...turn));
  dark(ring(0.15, 0.013), 0.28, 1.47);
  for (let k = 0; k < 4; k++) dark(slab(0.016, 0.4, 0.008, 0.003), 0.28, 1.47, 0, 0, (k / 4) * Math.PI);
  dark(slab(1.0, 0.03, 0.008, 0.002), 0, 1.3);
  dark(slab(0.13, 0.11, 0.008, 0.004), -0.3, 1.36);
  dark(slab(0.05, 0.02, 0.008, 0.003), -0.39, 1.38, 0, 0, 0.7);
  dark(ring(0.045, 0.006, Math.PI), -0.3, 1.415);
  thing(slab(1.6, 0.07, 2.0, 0.02), "painted", [0.035, 0.04, 0.05], put(0, 1.97, -1.1));
  thing(spun("0 0.34, 0.07 0.34, 0.075 0.3, 0.055 0.28, 0.055 0, 0 0", 24), "iron", COLOUR.iron, put(0.38, 2.0, -1.5));
}

function mast({ thing, world }) {
  const foot = V(0, 0.6, 0.5),
    head = V(0, 3.7, 0.42),
    stick = (a, b, r0, r1, colour) =>
      thing(drum(r1, r0, a.distanceTo(b), 20), "wood", colour, world.clone().multiply(between(a, b)));
  stick(
    foot,
    head,
    0.055,
    0.035,
    COLOUR.pine.map((c) => c * 0.55),
  );
  for (const end of [V(0, 1.14, 3.05), V(0.95, 0.66, -0.6), V(-0.95, 0.66, -0.6), V(0, 0.64, -3.15)])
    rope(hang(head, end, 0.05, 8), 0.009, { sides: 4 }).forEach((g) =>
      thing(
        g,
        "rope",
        COLOUR.hemp.map((c) => c * 0.6),
      ),
    );
  thing(wire(curve("0 3.0 0.43, 0 3.05 0.1, 0 2.98 -0.02", 12), 0.014, 8, V(1, 0, 0)), "iron", COLOUR.iron);
}

export async function adrift(all, { eye, look, calm = 0.4, heel = 0.035 }) {
  const u = shared();
  u.uLamp.value.set(0, LAMP_Y, 0);
  const lamps = [],
    { shore } = await buildIsland(u, atOnce),
    frame = new Group(),
    boat = new Group(),
    aside = AWAY * Math.SQRT1_2;
  frame.position.set(-aside, 0, aside);
  frame.rotation.y = Math.atan2(aside, -aside);
  boat.position.y = 0.16;
  boat.rotation.set(-0.02, TURNED, heel);
  boat.scale.setScalar(1.25);
  frame.add(boat);
  frame.updateMatrixWorld(true);
  const nothing = () => 0,
    ship = { lantern: 2.6, lanterns: [() => [0, 2.47, -0.02, 1.15, { hung: true }]] },
    tools = toolbox(all, ship, boat.matrixWorld.clone(), { beam: nothing, edge: nothing, lamps });
  hull(tools);
  cabin(tools);
  mast(tools);
  lanterns(tools, { y0: 0, S: 0 });
  // What the windows throw out over the edge and onto the water
  for (const [x, z] of [
    [0, -2.3],
    [1.0, -1.1],
    [-1.0, -1.1],
  ])
    lamps.push({ p: tools.place(V(x, 1.5, z)), r: 0.14, light: WARM.map((c) => c * 0.8) });

  const out = (p) => V(...p).applyMatrix4(frame.matrixWorld),
    from = out(eye);
  all.add(sea(from, { calm }), "water");
  return { eye: from, to: out(look), lamps, shore, lamp: u.uLamp.value, frame };
}
