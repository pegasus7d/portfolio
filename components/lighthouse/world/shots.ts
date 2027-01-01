import type { Filled } from "@/lib/list";

/**
 * Where the camera stands for each scene, what it looks at, and where the
 * lighthouse sits in the frame (x: right, y: up) so the words have room.
 */
export interface Shot {
  from: [number, number, number];
  to: [number, number, number];
  shift: [number, number];
  phone: [number, number];
  lens: number;
  /** On a tall screen the words are below, so there the whole tower has to stand above them */
  tall?: Pick<Shot, "from" | "to">;
}
export const SHOTS: Filled<Shot> = [
  { from: [-34, 7, 98], to: [0, 19, 0], shift: [0.25, 0.02], phone: [0.14, -0.21], lens: 36 },
  { from: [44, 10, 46], to: [-2, 17, 0], shift: [-0.2, -0.02], phone: [0, -0.03], lens: 42 },
  {
    from: [17, 38, 21],
    to: [0, 33, 0],
    shift: [0.22, 0.02],
    phone: [0, 0.13],
    lens: 44,
    tall: { from: [22, 40, 50], to: [0, 24, 0] },
  },
  {
    from: [-31, 50, 40],
    to: [0, 24, -8],
    shift: [-0.22, 0.04],
    phone: [0, 0.08],
    lens: 46,
    // From the other side, where the cottage stands behind the tower and not under the words
    tall: { from: [44, 66, 20], to: [0, 20, -2] },
  },
];
/**
 * The words of each result lie beside the tower: 1 right of it, -1 left. The beam on that side then leans away from
 * the viewer (more than 0) or towards them, whichever lifts it above the words from where the camera stands.
 */
export const WORDS: Record<number, [side: number, lean: number]> = { 1: [1, -0.4], 2: [-1, 0.35], 3: [1, 0.65] };
/** After the last shot the camera climbs until the island is a mark on a map */
export const LEGS = SHOTS.length;
