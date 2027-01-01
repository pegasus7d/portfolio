import { BufferAttribute, Color } from "three";
import type { BufferGeometry } from "three";

/** Paints that more than one thing in the 3D world wears. What only one thing wears stands beside it. */
export const COAT = {
  /** The tower, and the cabin of the little boat */
  cream: 0xd8cfbf,
  /** Plaster and decks: the house, both boats */
  plaster: 0xcfc7b8,
  /** Roofs and rails */
  dark: 0x23262c,
  /** The band of the tower, and the hull of the little boat */
  red: 0x7a2f26,
  door: 0x5a2a20,
  stone: 0x8b8478,
};

/** The same colour for a whole part. Planks differ a little from each other, as real ones do. */
export function paint(g: BufferGeometry, hex: number, light = 1) {
  const flat = g.index ? g.toNonIndexed() : g,
    c = new Color(hex).multiplyScalar(light),
    n = flat.getAttribute("position").count,
    colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  flat.setAttribute("color", new BufferAttribute(colors, 3));
  flat.deleteAttribute("uv");
  return flat;
}
