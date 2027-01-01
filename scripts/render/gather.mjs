/** Collects everything that stands in a place as plain triangles: from the live world's own objects, and from shapes made here. */
import { Matrix4, Vector3 } from "three";
import { plant } from "./bvh.mjs";

/** What a thing is made of. The numbers are also used in looks.mjs. */
export const MADE_OF = {
  plain: 0,
  worn: 1,
  planks: 2,
  rock: 3,
  paint: 4,
  grass: 5,
  glow: 6,
  water: 7,
  glass: 8,
  wood: 9,
  rope: 10,
  brass: 11,
  crate: 12,
  bulb: 13,
  painted: 14,
  iron: 15,
  tar: 16,
  cloth: 17,
  paper: 18,
  rubber: 19,
  ink: 20,
  desk: 21,
};

export function gather() {
  const corners = [],
    normals = [],
    colours = [],
    kinds = [],
    pieces = [],
    own = [];
  const v = new Vector3();

  /** Adds one shape. `matrix` puts it in the world; its own measure stays known, so grain and scratches lie along it. */
  function add(
    geometry,
    kind,
    { matrix = new Matrix4(), colour = [1, 1, 1], seed = pieces.length * 0.618, mark = 0 } = {},
  ) {
    if (MADE_OF[kind] === undefined)
      throw new Error(`Nothing is made of "${kind}": add it to MADE_OF in gather.mjs and to looks.mjs`);
    const shape = geometry.index ? geometry.toNonIndexed() : geometry,
      p = shape.getAttribute("position"),
      paint = shape.getAttribute("color");
    if (!shape.getAttribute("normal")) shape.computeVertexNormals();
    const n = shape.getAttribute("normal"),
      turn = matrix.clone().invert().transpose(),
      piece = pieces.length;
    pieces.push([seed % 1, mark]);
    own.push(matrix.clone().invert());
    for (let t = 0; t < p.count; t += 3) {
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(p, t + k).applyMatrix4(matrix);
        corners.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, t + k).transformDirection(turn);
        normals.push(v.x, v.y, v.z);
      }
      const c = paint
        ? [0, 1, 2].map(
            (k) => (paint.getComponent(t, k) + paint.getComponent(t + 1, k) + paint.getComponent(t + 2, k)) / 3,
          )
        : colour;
      colours.push(c[0], c[1], c[2]);
      kinds.push(MADE_OF[kind], piece);
    }
    return piece;
  }

  /** Adds an object of the live world as it is. `keep` can leave parts out, `as` can say what something is made of, and `from` where the list of a repeated thing begins. */
  function addObject(object, { as = {}, keep = () => true, from = {} } = {}) {
    object.updateMatrixWorld(true);
    object.traverse((o) => {
      if (!o.isMesh || !o.material || o.material.isShaderMaterial || o.material.colorWrite === false || !keep(o))
        return;
      for (let up = o; up; up = up.parent) if (!up.visible) return;
      const m = o.material,
        name = m.isMeshBasicMaterial ? "glow" : m.customProgramCacheKey(),
        kind = as[name] ?? { lining: "worn" }[name] ?? name,
        colour = m.color ? [m.color.r, m.color.g, m.color.b] : [1, 1, 1];
      if (!o.isInstancedMesh) {
        add(o.geometry, kind, { matrix: o.matrixWorld, colour });
        return;
      }
      const each = new Matrix4();
      for (let i = from[kind] ?? 0; i < o.count; i++) {
        o.getMatrixAt(i, each);
        add(o.geometry, kind, { matrix: o.matrixWorld.clone().multiply(each), colour });
      }
    });
  }

  /** Everything as the graphics chip wants it */
  function pack() {
    const points = new Float32Array(corners),
      { tree, order } = plant(points),
      count = order.length,
      shapes = new Float32Array(count * 12),
      skins = new Float32Array(count * 12),
      frames = new Float32Array(pieces.length * 16);
    order.forEach((from, to) => {
      const c = points.subarray(from * 9, from * 9 + 9),
        a = to * 12;
      shapes.set(
        [
          c[0],
          c[1],
          c[2],
          kinds[from * 2],
          c[3] - c[0],
          c[4] - c[1],
          c[5] - c[2],
          kinds[from * 2 + 1],
          c[6] - c[0],
          c[7] - c[1],
          c[8] - c[2],
          0,
        ],
        a,
      );
      for (let k = 0; k < 3; k++)
        skins.set(
          [
            normals[from * 9 + k * 3],
            normals[from * 9 + k * 3 + 1],
            normals[from * 9 + k * 3 + 2],
            colours[from * 3 + k],
          ],
          a + k * 4,
        );
    });
    own.forEach((m, i) => {
      const e = m.elements;
      frames.set(
        [e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14], ...pieces[i], 0, 0],
        i * 16,
      );
    });
    return { tree, shapes, skins, frames, count };
  }
  return { add, addObject, pack, raw: () => [corners, normals, colours, kinds] };
}
