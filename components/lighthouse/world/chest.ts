import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";
import type { BufferGeometry, Texture } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { nearer } from "@/lib/smooth";
import { PLANKS, WORN } from "@/components/harbour/ship";
import type { Shared } from "./glsl";
import { halo } from "./life";
import { surface } from "./materials";

/** Metres: how wide it is, how deep, and how high without its lid */
const WIDE = 1.5,
  DEEP = 0.86,
  HIGH = 0.6,
  ROUND = DEEP / 2;
/** How far the lid swings, in radians. Once found it stays a little open. */
const SWING = 1.75,
  AJAR = 0.2;

/** The same colour for a whole part. Planks differ a little from each other, as real ones do. */
function paint(g: BufferGeometry, hex: number, light = 1) {
  const flat = g.index ? g.toNonIndexed() : g,
    c = new Color(hex).multiplyScalar(light),
    n = flat.getAttribute("position").count,
    colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  flat.setAttribute("color", new BufferAttribute(colors, 3));
  flat.deleteAttribute("uv");
  return flat;
}
const OAK = 0x7a5634,
  IRON = 0x34363b,
  HOLE = 0x050505; // the keyhole
const board = (w: number, h: number, d: number, x: number, y: number, z: number, light: number) =>
  paint(new RoundedBoxGeometry(w, h, d, 2, 0.012).translate(x, y, z), OAK, light);
const plate = (w: number, h: number, d: number, x: number, y: number, z: number) =>
  paint(new RoundedBoxGeometry(w, h, d, 2, 0.008).translate(x, y, z), IRON);
const nail = (x: number, y: number, z: number) => paint(new SphereGeometry(0.018, 8, 6).translate(x, y, z), 0x55585e);
const STRAPS = [-0.56, 0.56];

/**
 * One sea chest: worn oak and iron, like the boats. It holds the resume. Its front looks along +z and it stands on y = 0.
 * Closed, a little light comes out below the lid, so people see that there is something in it.
 */
export function buildChest(u: Shared, glow: Texture) {
  const oak = surface(u, "planks", { vertexColors: true, roughness: 0.8 }, PLANKS),
    iron = surface(u, "worn", { vertexColors: true, roughness: 0.55, metalness: 0.25 }, WORN);
  const wood: BufferGeometry[] = [],
    metal: BufferGeometry[] = [];
  for (const [i, shade] of [0.86, 1.06, 0.95].entries()) {
    const y = 0.1 + i * 0.2;
    for (const s of [1, -1])
      wood.push(
        board(WIDE, 0.19, 0.05, 0, y, s * (ROUND - 0.025), shade),
        board(0.05, 0.19, DEEP - 0.1, s * (WIDE / 2 - 0.025), y, 0, shade * 0.94),
      );
  }
  wood.push(board(WIDE - 0.08, 0.05, DEEP - 0.08, 0, 0.03, 0, 0.6));
  for (const s of [1, -1]) {
    // Iron around the corners, and a ring to carry it by
    for (const z of [1, -1])
      metal.push(
        plate(0.1, HIGH, 0.03, s * (WIDE / 2 - 0.045), HIGH / 2, z * (ROUND + 0.006)),
        plate(0.03, HIGH, 0.1, s * (WIDE / 2 + 0.006), HIGH / 2, z * (ROUND - 0.045)),
      );
    metal.push(
      paint(
        new TorusGeometry(0.11, 0.016, 8, 18)
          .rotateY(Math.PI / 2)
          .rotateZ(s * 0.24)
          .translate(s * (WIDE / 2 + 0.05), 0.3, 0),
        IRON,
      ),
      plate(0.03, 0.09, 0.2, s * (WIDE / 2 + 0.012), 0.42, 0),
    );
  }
  for (const x of STRAPS) {
    metal.push(plate(0.085, HIGH, 0.03, x, HIGH / 2, ROUND + 0.01));
    for (const y of [0.08, 0.3, 0.52]) metal.push(nail(x, y, ROUND + 0.028));
  }
  metal.push(
    plate(WIDE + 0.03, 0.05, 0.03, 0, 0.03, ROUND + 0.008),
    plate(0.2, 0.2, 0.035, 0, 0.47, ROUND + 0.012),
    paint(new CylinderGeometry(0.022, 0.022, 0.02, 10).rotateX(Math.PI / 2).translate(0, 0.47, ROUND + 0.034), HOLE),
    paint(new BoxGeometry(0.018, 0.06, 0.02).translate(0, 0.435, ROUND + 0.034), HOLE),
  );

  // The lid turns on its back edge, so it is built around that line
  const slats: BufferGeometry[] = [],
    bands: BufferGeometry[] = [],
    COUNT = 8;
  for (let i = 0; i < COUNT; i++) {
    const a = ((i + 0.5) / COUNT) * Math.PI;
    slats.push(
      paint(
        new RoundedBoxGeometry(WIDE, 0.045, 2 * ROUND * Math.sin(Math.PI / COUNT / 2) + 0.004, 2, 0.01)
          .translate(0, ROUND - 0.022, 0)
          .rotateX(Math.PI / 2 - a)
          .translate(0, 0, ROUND),
        OAK,
        0.9 + (0.2 * ((i * 5) % 3)) / 2,
      ),
    );
  }
  for (const s of [1, -1])
    slats.push(
      paint(
        new CylinderGeometry(ROUND - 0.04, ROUND - 0.04, 0.045, 24, 1, false, 0, Math.PI)
          .rotateZ(Math.PI / 2)
          .rotateX(-Math.PI / 2)
          .translate(s * (WIDE / 2 - 0.03), 0, ROUND),
        OAK,
        0.85,
      ),
    );
  for (const x of [...STRAPS, -WIDE / 2 + 0.03, WIDE / 2 - 0.03]) {
    bands.push(
      paint(
        new CylinderGeometry(ROUND + 0.014, ROUND + 0.014, 0.085, 28, 1, true, 0, Math.PI)
          .rotateZ(Math.PI / 2)
          .rotateX(-Math.PI / 2)
          .translate(x, 0, ROUND),
        IRON,
      ),
    );
    for (const a of [0.35, 0.95, 1.57, 2.2])
      bands.push(nail(x, Math.sin(a) * (ROUND + 0.02), ROUND + Math.cos(a) * (ROUND + 0.02)));
  }
  bands.push(plate(0.1, 0.2, 0.03, 0, -0.03, DEEP + 0.022));

  const lid = new Group(),
    group = new Group();
  lid.position.set(0, HIGH, -ROUND);
  const planks = new Mesh(mergeGeometries(slats), oak),
    straps = new Mesh(mergeGeometries(bands), iron);
  lid.add(planks, straps);
  const body = new Mesh(mergeGeometries(wood), oak),
    fittings = new Mesh(mergeGeometries(metal), iron);
  for (const m of [body, fittings, planks, straps]) m.castShadow = m.receiveShadow = true;

  // What is inside: a rolled sheet, and light
  const paper = new Mesh(
    new CylinderGeometry(0.075, 0.075, 1.02, 18).rotateZ(Math.PI / 2).translate(0, HIGH - 0.12, 0.06),
    new MeshBasicMaterial({ color: new Color(1.5, 1.32, 0.98) }),
  );
  const gold = new MeshBasicMaterial(),
    bed = new Mesh(new PlaneGeometry(WIDE - 0.1, DEEP - 0.1).rotateX(-Math.PI / 2).translate(0, HIGH - 0.18, 0), gold);
  const seam = new Mesh(new BoxGeometry(WIDE - 0.14, 0.014, 0.012).translate(0, HIGH + 0.002, ROUND - 0.004), gold);
  const near = halo(glow, 2.4, 1),
    shaft = halo(glow, 1, 1);
  near.position.set(0, HIGH + 0.05, 0.1);
  group.add(body, fittings, lid, paper, bed, seam, near, shaft);
  let open = 0;

  return {
    group,
    /** The middle of its front edge, where the paper comes out */
    mouth: HIGH + 0.1,
    /** Moves the lid. `step` is in seconds, `day` is 1 in full sunrise, when its light has to be stronger to be seen. */
    update(step: number, seconds: number, wide: boolean, found: boolean, day: number) {
      const goal = wide ? 1 : found ? AJAR : 0;
      open = nearer(open, goal, goal > open ? 13 : 5, step);
      if (Math.abs(goal - open) < 0.002) open = goal;
      lid.rotation.x = -open * SWING;
      // Breathing slowly, like embers
      const breath = 0.9 + 0.1 * Math.sin(seconds * 1.1),
        light = (0.55 + open * 1.3) * breath;
      gold.color.setRGB(3.2, 1.9, 0.72).multiplyScalar(light);
      near.material.color.setRGB(1, 0.72, 0.4).multiplyScalar((0.5 + open * 0.8 + day * 0.12) * breath);
      near.scale.setScalar(1.9 + open * 2.4);
      shaft.material.color.setRGB(1, 0.74, 0.42).multiplyScalar(Math.max(0, open - 0.1) * 0.75);
      shaft.position.set(0, HIGH + 0.4 + open * 1.1, 0);
      shaft.scale.set(1.7, 1 + open * 3.6, 1);
    },
    moving: (wide: boolean, found: boolean) => open !== (wide ? 1 : found ? AJAR : 0),
  };
}
