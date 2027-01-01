import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { smooth } from "@/lib/smooth";
import { CLOSE_BY, TUFTS, grassFrom } from "./grass";
import { fbm, noise, random, ridged } from "./noise";
import { GRASS, PAINT, PLAIN, ROCK, surface } from "./materials";
import type { Shared } from "./glsl";
import type { Breathe } from "./breathe";
import { COAT } from "./paints";

/** Metres. The tower stands at the centre, the lamp at LAMP_Y. */
export const TOP = 13;
export const LAMP_Y = TOP + 22.2;
const AROUND = 360;
const RINGS = 150;

const edge = (a: number) => {
  const x = Math.cos(a),
    z = Math.sin(a);
  return (
    27 + 15 * fbm(x * 1.3 + 5, z * 1.3 + 2, 0, 3) + 5 * ridged(x * 3 + 1, z * 3 + 7, 0, 3) + 7 * Math.max(0, -x) ** 2
  );
};

/** Height of the grassy top, before the cliff starts */
function ground(x: number, z: number) {
  const r = Math.hypot(x, z);
  const calm = smooth(5, 15, r);
  return TOP + calm * (fbm(x * 0.07 + 3, z * 0.07, 0, 3) - 0.45) * 5.4 - (r / 34) ** 2 * 2.6;
}

/** Grass, cliff and shore as one sheet, folded so the cliff faces get real detail */
async function buildRock(breathe: Breathe) {
  const pos = new Float32Array((RINGS + 1) * (AROUND + 1) * 3);
  const shore = new Float32Array(AROUND);
  let i = 0;
  for (let ring = 0; ring <= RINGS; ring++) {
    await breathe();
    const u = ring / RINGS;
    for (let s = 0; s <= AROUND; s++) {
      const a = ((s % AROUND) / AROUND) * Math.PI * 2;
      const cx = Math.cos(a),
        cz = Math.sin(a);
      const R = edge(a);
      const cliff = smooth(0.36, 0.44, u) * (1 - smooth(0.86, 1, u));
      const rho = u < 0.4 ? (u / 0.4) * 0.8 : u < 0.8 ? 0.8 + ((u - 0.4) / 0.4) * 0.2 : 1 + ((u - 0.8) / 0.2) * 0.42;
      let r = rho * R;
      const brink = ground(cx * R * 0.8, cz * R * 0.8);
      let y =
        u < 0.4
          ? ground(cx * r, cz * r)
          : u < 0.8
            ? brink + (0.9 - brink) * ((u - 0.4) / 0.4) ** 0.92
            : 0.9 - ((u - 0.8) / 0.2) * 6;
      const px = cx * r,
        pz = cz * r;
      const crag = ridged(px * 0.11, y * 0.09, pz * 0.11, 5) - 0.5;
      const step = noise(y * 0.62 + fbm(px * 0.05, pz * 0.05) * 5, 3.3) - 0.5;
      r += cliff * (crag * 9 + step * 2.6 + (fbm(px * 0.5, y * 0.5, pz * 0.5, 3) - 0.45) * 2.2);
      y +=
        cliff * (fbm(px * 0.3, pz * 0.3, y * 0.3, 3) - 0.45) * 2 +
        (u < 0.4 ? (noise(px * 0.9, pz * 0.9) - 0.5) * 0.22 * smooth(5, 9, r) : 0);
      if (s < AROUND && y > 0) shore[s] = Math.max(shore[s] ?? 0, r);
      pos[i++] = cx * r;
      pos[i++] = y;
      pos[i++] = cz * r;
    }
  }
  const index = new Uint32Array(RINGS * AROUND * 6);
  let k = 0;
  const row = AROUND + 1;
  for (let ring = 0; ring < RINGS; ring++)
    for (let s = 0; s < AROUND; s++) {
      const a = ring * row + s,
        b = a + 1,
        c = a + row,
        d = c + 1;
      index.set([a, b, c, b, d, c], k);
      k += 6;
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(pos, 3));
  geometry.setIndex(new BufferAttribute(index, 1));
  await breathe();
  geometry.computeVertexNormals();
  await breathe();
  return { geometry, shore };
}

const tint = (g: BufferGeometry, hex: number) => {
  const c = new Color(hex);
  const n = g.getAttribute("position").count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new BufferAttribute(colors, 3));
  g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
};
const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, turn = 0) =>
  tint(new BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z), hex);

function buildTower(u: Shared) {
  const group = new Group();
  const IRON = 0x17191d;
  const walls: BufferGeometry[] = [];
  const width = (t: number) => 3.25 - 1.3 * t + 0.35 * (1 - t) ** 6;
  const bands = 5;
  for (let b = 0; b < bands; b++) {
    const points: Vector2[] = [];
    for (let j = 0; j <= 8; j++) {
      const t = (b + j / 8) / bands;
      points.push(new Vector2(width(t), t * 19));
    }
    walls.push(tint(new LatheGeometry(points, 56), b % 2 ? COAT.dark : COAT.cream));
  }
  walls.push(tint(new CylinderGeometry(3.9, 4.2, 0.9, 40).translate(0, 0.1, 0), COAT.stone));
  const tower = new Mesh(mergeGeometries(walls), surface(u, "paint", { vertexColors: true, roughness: 0.82 }, PAINT));

  const iron: BufferGeometry[] = [
    tint(new CylinderGeometry(3.05, 2.0, 0.9, 40).translate(0, 19.3, 0), COAT.stone),
    tint(new CylinderGeometry(3.15, 3.15, 0.16, 40).translate(0, 19.82, 0), IRON),
    tint(new TorusGeometry(3.02, 0.035, 6, 48).rotateX(Math.PI / 2).translate(0, 20.95, 0), IRON),
    tint(new TorusGeometry(3.02, 0.025, 6, 48).rotateX(Math.PI / 2).translate(0, 20.4, 0), IRON),
    tint(new CylinderGeometry(1.62, 1.7, 0.75, 32).translate(0, 20.2, 0), COAT.cream),
    tint(new CylinderGeometry(1.95, 1.75, 0.2, 32).translate(0, 23.75, 0), IRON),
    tint(
      new SphereGeometry(1.78, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1).translate(0, 23.8, 0),
      COAT.red,
    ),
    tint(new CylinderGeometry(0.2, 0.34, 0.5, 14).translate(0, 25.2, 0), IRON),
    tint(new SphereGeometry(0.24, 14, 10).translate(0, 25.6, 0), IRON),
    tint(new CylinderGeometry(0.03, 0.03, 1.9, 6).translate(0, 26.6, 0), IRON),
  ];
  for (let p = 0; p < 26; p++) {
    const a = (p / 26) * Math.PI * 2;
    iron.push(
      tint(new CylinderGeometry(0.025, 0.025, 1.1, 5).translate(Math.cos(a) * 3.02, 20.4, Math.sin(a) * 3.02), IRON),
    );
  }
  for (let p = 0; p < 10; p++) {
    const a = (p / 10) * Math.PI * 2;
    iron.push(
      tint(new CylinderGeometry(0.045, 0.045, 3.2, 5).translate(Math.cos(a) * 1.6, 22.1, Math.sin(a) * 1.6), IRON),
    );
  }
  const metal = new Mesh(mergeGeometries(iron), surface(u, "plain", { vertexColors: true, roughness: 0.6 }, PLAIN));

  // Lit windows up the stairs, and the lens
  const glow: BufferGeometry[] = [];
  for (const [t, a] of [
    [0.24, 0.5],
    [0.5, 1.15],
    [0.76, 0.7],
  ] as const) {
    const r = width(t) + 0.02;
    glow.push(new BoxGeometry(0.14, 1.05, 0.56).rotateY(-a).translate(Math.cos(a) * r, t * 19, Math.sin(a) * r));
  }
  const panes = new Mesh(mergeGeometries(glow), new MeshBasicMaterial({ color: new Color(2.4, 1.25, 0.42) }));
  const lens = new Mesh(
    new SphereGeometry(0.62, 24, 18).scale(1, 1.5, 1).translate(0, 22.2, 0),
    new MeshBasicMaterial({ color: new Color(9, 7.4, 4.8) }),
  );
  const door = new Mesh(box(0.3, 2.1, 1.15, 3.42, 1.55, 0, COAT.door, 0), metal.material);
  door.rotation.y = -0.9;
  for (const m of [tower, metal, door]) m.castShadow = m.receiveShadow = true;
  lens.name = "lens";
  group.add(tower, metal, door, panes, lens);
  group.position.y = TOP;
  return group;
}

export function buildCottage(u: Shared) {
  const parts = [
    box(8, 3.1, 4.6, 0, 1.4, 0, COAT.plaster),
    box(1, 2.4, 1, 2.7, 5.1, 0, 0x7d746a),
    box(1.2, 0.18, 1.2, 2.7, 6.35, 0, 0x2a2c31),
    box(1, 2, 0.14, -0.4, 1.0, 2.32, COAT.door),
    box(3, 2.3, 3.4, -5.1, 1.0, -0.2, 0xbdb5a6),
  ];
  for (const [len, w, x, y] of [
    [8.7, 3.25, 0, 4.0],
    [3.5, 2.4, -5.2, 2.75],
  ] as const)
    for (const side of [-1, 1])
      parts.push(tint(new BoxGeometry(len, 0.18, w).rotateX(side * 0.72).translate(x, y, side * w * 0.36), 0x30343c));
  // Fill the gable ends under the roof
  parts.push(
    tint(
      new CylinderGeometry(0.01, 2.66, 2.1, 4, 1)
        .rotateY(Math.PI / 4)
        .scale(1, 1, 1.22)
        .scale(2.0, 1, 1)
        .translate(0, 3.95, 0),
      COAT.plaster,
    ),
  );
  const body = new Mesh(mergeGeometries(parts), surface(u, "plain", { vertexColors: true, roughness: 0.9 }, PLAIN));
  const panes = [-2.7, 1.5, 3.0].map((x) => new BoxGeometry(0.85, 1.0, 0.1).translate(x, 1.75, 2.33));
  panes.push(
    new BoxGeometry(0.1, 1.0, 0.85).translate(4.03, 1.75, 0.5),
    // The two that are seen at sunrise, from the west
    new BoxGeometry(0.1, 0.85, 0.8).translate(-6.62, 1.35, -0.2),
    new BoxGeometry(0.1, 0.7, 0.6).translate(-4.03, 4.1, 0),
  );
  const glass = new Mesh(mergeGeometries(panes), new MeshBasicMaterial({ color: new Color(2.6, 1.3, 0.42) }));
  body.castShadow = body.receiveShadow = true;
  const group = new Group();
  group.add(body, glass);
  const x = -13.5,
    z = 3.5;
  group.position.set(x, ground(x, z) - 0.15, z);
  group.rotation.y = 0.32;
  group.name = "cottage";
  return group;
}

/** Rocks close to the opening camera: x, y, z, size */
const CLOSE: Filled<[number, number, number, number]> = [
  [-25.6, 1.5, 85.4, 3.5],
  [-41.5, 0.7, 80.5, 3.6],
  [-29.5, -0.6, 81.5, 2.6],
  [-37.5, -0.9, 77.5, 2.4],
];

async function scatter(u: Shared, shore: Float32Array, breathe: Breathe) {
  const next = random(7);
  const group = new Group();
  const m = new Matrix4(),
    q = new Quaternion(),
    up = new Vector3(0, 1, 0),
    at = new Vector3(),
    size = new Vector3();

  // Boulders along the waterline and a few on the grass
  const stone = new IcosahedronGeometry(1, 3);
  const p = stone.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    if (i % 100 === 0) await breathe();
    at.fromBufferAttribute(p, i);
    at.multiplyScalar(0.72 + 0.62 * ridged(at.x * 0.9 + 4, at.y * 0.9, at.z * 0.9, 3));
    p.setXYZ(i, at.x, at.y, at.z);
  }
  stone.computeVertexNormals();
  const rocks = new InstancedMesh(stone, surface(u, "rock", { roughness: 0.93 }, ROCK), 170 + CLOSE.length);
  for (let i = 0; i < 170; i++) {
    const a = next() * Math.PI * 2;
    const onGrass = i > 150;
    const r = onGrass
      ? 8 + next() * 15
      : (shore[Math.floor((a / (Math.PI * 2)) * AROUND) % AROUND] ?? 0) + next() ** 1.6 * 9 - 2.2;
    const s = onGrass ? 0.3 + next() * 0.6 : 0.5 + next() ** 2.4 * 3.2;
    at.set(Math.cos(a) * r, onGrass ? ground(Math.cos(a) * r, Math.sin(a) * r) : -0.35 + next() * 0.5, Math.sin(a) * r);
    q.setFromAxisAngle(size.set(next() - 0.5, next(), next() - 0.5).normalize(), next() * 6);
    rocks.setMatrixAt(i, m.compose(at, q, size.set(s, s * (0.55 + next() * 0.4), s)));
  }
  // A few right in front of the first view, for depth
  CLOSE.forEach(([x, y, z, s], i) => {
    q.setFromAxisAngle(size.set(0.3 * i - 0.5, 1, 0.2).normalize(), i * 2.1);
    rocks.setMatrixAt(170 + i, m.compose(at.set(x, y, z), q, size.set(s, s * 0.78, s)));
  });
  rocks.castShadow = rocks.receiveShadow = true;

  // Wind-blown grass
  const blade = mergeGeometries(
    [0, 1, 2, 3, 4].map((i) => {
      const a = i * 1.26;
      return new ConeGeometry(0.045, 0.75 + (i % 3) * 0.22, 3, 2, true)
        .translate(0, 0.38, 0)
        .rotateZ(0.32 * Math.cos(a))
        .rotateX(0.32 * Math.sin(a))
        .translate(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12);
    }),
  );
  const count = TUFTS,
    near = CLOSE_BY;
  const grass = new InstancedMesh(
    blade,
    surface(u, "grass", { color: 0x565a2c, roughness: 1 }, GRASS, true),
    count + near,
  );
  for (let i = 0; i < count; i++) {
    if (i % 100 === 0) await breathe();
    const a = next() * Math.PI * 2;
    const r = 4.6 + Math.sqrt(next()) * (edge(a) * 0.8 - 4.8);
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const thick = fbm(x * 0.16, z * 0.16, 2, 2);
    const s = (0.45 + next() * 0.75) * smooth(0.18, 0.5, thick);
    q.setFromAxisAngle(up, next() * 6.3);
    grass.setMatrixAt(near + i, m.compose(at.set(x, ground(x, z) - 0.05, z), q, size.set(s, s, s)));
  }
  for (let i = 0; i < near; i++) {
    const [x, y, z, s] = itemAt(CLOSE, i % 3 === 0 ? 1 : 0);
    const a = next() * Math.PI * 2,
      r = Math.sqrt(next()) * s * 0.62;
    const px = Math.cos(a) * r,
      pz = Math.sin(a) * r,
      k = 0.55 + next() * 0.7;
    q.setFromAxisAngle(up, next() * 6.3);
    grass.setMatrixAt(
      i,
      m.compose(at.set(x + px, y + Math.sqrt(s * s - r * r) * 0.72 - 0.25, z + pz), q, size.set(k, k, k)),
    );
  }
  grass.receiveShadow = true;

  // Fence along the seaward edge, and stepping stones from the cottage to the tower
  const bits: BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) {
    const a = 0.35 + i * 0.075,
      r = edge(a) * 0.72;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    bits.push(box(0.12, 1.25, 0.12, x, ground(x, z) + 0.5, z, 0x6d6457, i));
  }
  for (let i = 0; i < 9; i++) {
    const t = i / 8,
      x = -9.4 + t * 6.2,
      z = 5.6 + Math.sin(t * 3) * 0.9 - t * 1.8;
    bits.push(box(0.95, 0.12, 0.7, x, ground(x, z) + 0.06, z, COAT.stone, i * 1.7));
  }
  const small = new Mesh(mergeGeometries(bits), surface(u, "plain", { vertexColors: true, roughness: 0.9 }, PLAIN));
  small.castShadow = small.receiveShadow = true;
  group.add(rocks, grass, small);
  // The rocks close to the opening camera come last, so a shorter list leaves them out. Their grass comes first, see grass.ts
  return {
    group,
    /** What is drawn from this far away from the lighthouse, with or without the rocks in front of the opening camera */
    seenFrom: (metres: number, close: boolean) => {
      const { share, tufts } = grassFrom(metres);
      rocks.count = close ? 170 + CLOSE.length : 170;
      u.uGrass.value = share;
      u.uCloseBy.value = close ? 1 : 0;
      grass.count = near + tufts;
    },
  };
}

export async function buildIsland(u: Shared, breathe: Breathe) {
  const { geometry, shore } = await buildRock(breathe);
  const rock = new Mesh(geometry, surface(u, "rock", { roughness: 0.93 }, ROCK));
  rock.castShadow = rock.receiveShadow = true;
  const group = new Group();
  group.add(rock, buildTower(u));
  await breathe();
  group.add(buildCottage(u));
  await breathe();
  const { group: loose, seenFrom } = await scatter(u, shore, breathe);
  group.add(loose);
  return { group, shore, seenFrom };
}
