/** Shapes for things close to the eye. Every length is in metres. */
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const at = (x, y, z, turnY = 0, tiltX = 0, tiltZ = 0) =>
  new Matrix4()
    .makeRotationY(turnY)
    .multiply(new Matrix4().makeRotationX(tiltX))
    .multiply(new Matrix4().makeRotationZ(tiltZ))
    .setPosition(x, y, z);

function fromTriangles(list, smoothNormals) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(list), 3));
  if (smoothNormals) g.setAttribute("normal", new BufferAttribute(new Float32Array(smoothNormals), 3));
  else g.computeVertexNormals();
  return g;
}

/** Pulls an outline (points across and up) along a line. Flat faces with sharp edges, or round when `soft`. */
export function pull(outline, line, { up = new Vector3(0, 1, 0), soft = false, turn } = {}) {
  const n = outline.length,
    rings = line.map((p, i) => {
      const way = line[Math.min(i + 1, line.length - 1)]
          .clone()
          .sub(line[Math.max(i - 1, 0)])
          .normalize(),
        side = new Vector3().crossVectors(up, way).normalize(),
        top = new Vector3().crossVectors(way, side),
        a = turn?.(i) ?? 0,
        c = Math.cos(a),
        s = Math.sin(a);
      return outline.map(([x, y]) => {
        const u = x * c - y * s,
          v = x * s + y * c;
        return {
          p: p.clone().addScaledVector(side, u).addScaledVector(top, v),
          n: side.clone().multiplyScalar(u).addScaledVector(top, v).normalize(),
        };
      });
    });
  const list = [],
    normals = [],
    put = (...q) =>
      q.forEach((o) => {
        list.push(o.p.x, o.p.y, o.p.z);
        normals.push(o.n.x, o.n.y, o.n.z);
      });
  for (let i = 0; i + 1 < rings.length; i++)
    for (let k = 0; k < n; k++) {
      const a = rings[i][k],
        b = rings[i][(k + 1) % n],
        c = rings[i + 1][(k + 1) % n],
        d = rings[i + 1][k];
      put(a, b, c, a, c, d);
    }
  for (const [ring, flip] of [
    [rings[0], true],
    [rings[rings.length - 1], false],
  ])
    for (let k = 1; k + 1 < n; k++) {
      const t = flip ? [ring[0], ring[k + 1], ring[k]] : [ring[0], ring[k], ring[k + 1]];
      put(...t);
    }
  return fromTriangles(list, soft ? normals : undefined);
}
/** The outline of a sawn board whose edges have worn round */
export const sawn = (wide, thick, edge = 0.006) => {
  const w = wide / 2,
    t = thick / 2;
  return [
    [-w, -t],
    [w, -t],
    [w, t - edge],
    [w - edge * 0.35, t - edge * 0.3],
    [w - edge, t],
    [-w + edge, t],
    [-w + edge * 0.35, t - edge * 0.3],
    [-w, t - edge],
  ];
};
const round = (r, n) =>
  Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);

/** The points of an outline, written shortly: "0.1 0, 0.1 0.05" is the same as [[0.1, 0], [0.1, 0.05]] */
const pointsOf = (outline) =>
  typeof outline === "string" ? outline.split(", ").map((point) => point.split(" ").map(Number)) : outline;
export const curve = (points, steps) =>
  new CatmullRomCurve3(pointsOf(points).map((p) => new Vector3(...p))).getSpacedPoints(steps);
export const wire = (points, r, sides = 6, up) => pull(round(r, sides), points, { soft: true, ...(up ? { up } : {}) });

/** Three strands laid around each other, as real rope is */
export function rope(points, r, { lay = 7, sides = 7 } = {}) {
  let length = 0;
  for (let i = 1; i < points.length; i++) length += points[i].distanceTo(points[i - 1]);
  const line = new CatmullRomCurve3(points),
    steps = Math.ceil((length / (r * lay)) * 11),
    path = line.getSpacedPoints(steps),
    strands = [],
    side = new Vector3(),
    top = new Vector3(),
    way = new Vector3(),
    up = new Vector3(0, 1, 0);
  for (let k = 0; k < 3; k++) {
    const strand = path.map((p, i) => {
      way
        .copy(path[Math.min(i + 1, steps)])
        .sub(path[Math.max(i - 1, 0)])
        .normalize();
      if (Math.abs(way.y) > 0.9) up.set(1, 0, 0);
      else up.set(0, 1, 0);
      side.crossVectors(up, way).normalize();
      top.crossVectors(way, side);
      const a = (i / steps) * (length / (r * lay)) * Math.PI * 2 + (k / 3) * Math.PI * 2;
      return p
        .clone()
        .addScaledVector(side, Math.cos(a) * r * 0.52)
        .addScaledVector(top, Math.sin(a) * r * 0.52);
    });
    strands.push(pull(round(r * 0.56, sides), strand, { soft: true }));
  }
  return strands;
}
/** A line hanging between two points */
export function hang(a, b, sag, steps = 40) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return new Vector3().lerpVectors(a, b, t).setY(a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t));
  });
}
/** A coil of rope on the deck: rings on rings, never quite even */
export function coil(x, y, z, r, turns, thick, seed = 1) {
  const points = [],
    n = 26;
  for (let i = 0; i <= turns * n; i++) {
    const a = (i / n) * Math.PI * 2,
      layer = Math.floor(i / n),
      wob = Math.sin(a * 2 + layer * 1.7 + seed) * 0.018 + Math.sin(a * 3 + layer * 2.9 * seed) * 0.012,
      rr = r + wob - (layer % 2) * thick * 0.9;
    points.push(
      new Vector3(x + Math.cos(a) * rr, y + thick + Math.min(i / n, turns) * thick * 1.55, z + Math.sin(a) * rr),
    );
  }
  const a = 0.3 * seed;
  points.unshift(
    new Vector3(x + r + 0.75, y + thick, z - 0.5 + a),
    new Vector3(x + r + 0.42, y + thick, z - 0.42 + a * 0.5),
    new Vector3(x + r + 0.1, y + thick, z - 0.2),
  );
  return points;
}
export const spun = (profile, sides = 48) =>
  new LatheGeometry(
    pointsOf(profile).map(([r, y]) => new Vector2(r, y)),
    sides,
  );
export const ball = (r, detail = 20) => new SphereGeometry(r, detail, Math.round(detail * 0.7));
export const drum = (top, bottom, high, sides = 32) => new CylinderGeometry(top, bottom, high, sides);
export const ring = (r, thick, arc = Math.PI * 2) => new TorusGeometry(r, thick, 12, 48, arc);
export const slab = (w, h, d, edge = 0.008) => new RoundedBoxGeometry(w, h, d, 2, edge);
/** Turns a thing that stands up so that it points from a to b, and puts it in the middle between them */
export const between = (a, b) =>
  new Matrix4().compose(
    a.clone().add(b).multiplyScalar(0.5),
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()),
    new Vector3(1, 1, 1),
  );

/** The sea around the eye: fine near by, coarse at the horizon, made of many long and short waves going roughly one way */
export function sea(eye, { wind = 2.5, calm = 1, moment = 0 } = {}) {
  const waves = [];
  let seed = 5;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 46; i++) {
    const long = 0.55 * 1.118 ** i * (0.9 + 0.2 * next()),
      k = (Math.PI * 2) / long,
      a = wind + (next() + next() + next() - 1.5) * 1.5;
    waves.push({
      x: Math.cos(a) * k,
      z: Math.sin(a) * k,
      dx: Math.cos(a),
      dz: Math.sin(a),
      high: 0.0085 * calm * long ** 0.78 * (long > 22 ? 0.35 : 1),
      at: next() * 6.28 + moment * Math.sqrt(9.81 * k),
      long,
    });
  }
  const around = 720,
    out = 520,
    place = (r, s) => {
      const far = 1.2 * 1.0148 ** r + r * 0.02,
        a = (s / around) * Math.PI * 2;
      let x = eye.x + Math.cos(a) * far,
        z = eye.z + Math.sin(a) * far,
        y = 0;
      const gap = Math.max(far * 0.0075, far * 0.0125),
        px = x,
        pz = z;
      for (const w of waves) {
        const seen = Math.min(1, Math.max(0, w.long / gap / 3 - 0.6));
        if (!seen) continue;
        const p = px * w.x + pz * w.z + w.at,
          h = w.high * seen;
        y += Math.sin(p) * h;
        x += w.dx * Math.cos(p) * h * 0.8;
        z += w.dz * Math.cos(p) * h * 0.8;
      }
      return [x, y, z];
    };
  const points = [],
    index = [];
  for (let r = 0; r < out; r++) for (let s = 0; s < around; s++) points.push(...place(r, s));
  for (let r = 0; r + 1 < out; r++)
    for (let s = 0; s < around; s++) {
      const a = r * around + s,
        b = r * around + ((s + 1) % around),
        c = a + around,
        d = b + around;
      index.push(a, b, c, b, d, c);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const n = g.getAttribute("normal");
  if (n.getY(0) < 0) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}
