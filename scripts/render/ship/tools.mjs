/** What every part of a ship needs: its colours, its own chance, and a way to put things down. */
import { Vector3 } from "three";
import { at, drum } from "../shapes.mjs";

/** The live world pauses while it is built, so that the page can answer. Here nobody is waiting. */
export const atOnce = async () => undefined;
export const V = (x, y, z) => new Vector3(x, y, z);
/** Colours of a place, as light and not as they look on a screen. Measured in docs/WORLD.md. */
export const COLOUR = {
  deck: [0.235, 0.145, 0.082],
  oak: [0.2, 0.105, 0.048],
  pine: [0.42, 0.27, 0.135],
  cream: [0.58, 0.52, 0.42],
  iron: [0.1, 0.105, 0.115],
  hemp: [0.36, 0.265, 0.155],
  white: [0.62, 0.58, 0.5],
  orange: [0.55, 0.13, 0.045],
  black: [0.02, 0.02, 0.022],
};
export const WARM = [1, 0.64, 0.33];

/** `world` is where the ship lies. `floor` says how high the deck is at a place along the ship. */
export function toolbox(all, ship, world, { beam, edge, lamps }) {
  const put = (x, y, z, ...turn) => world.clone().multiply(at(x, y, z, ...turn)),
    place = (v) => v.clone().applyMatrix4(world);
  const floor = (z) => 1.02 + Math.max(0, edge(z) - 1.75) * 0.7;
  let seed = 11;
  const chance = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    },
    some = (a, b) => a + (b - a) * chance();
  /** The same colour, a little darker or lighter. One number for all three parts, or wood turns pink and green. */
  const varied = (colour, a, b) => {
    const k = some(a, b);
    return colour.map((c) => c * k);
  };
  const thing = (geometry, kind, colour, matrix = world) => all.add(geometry, kind, { matrix, colour, seed: chance() });
  /** A thing made of many parts: gives back a way to place each part, measured from the foot of the thing. `size` makes all of it larger. */
  const stand = (x, y, z, turn = 0, size = 1) => {
    const foot = put(x, y, z, turn).scale(V(size, size, size));
    return (a, b, c, ...r) => foot.clone().multiply(at(a, b, c, ...r));
  };
  /** A small lamp inside a thing: what is seen of it, and the light it gives */
  const lamp = (geometry, matrix, strength, r = 0.02) => {
    all.add(geometry, "bulb", { matrix, colour: WARM.map((c) => c * 70) });
    lamps.push({ p: V(0, 0, 0).applyMatrix4(matrix), r, light: WARM.map((c) => c * strength) });
  };
  const nail = (x, y, z) => thing(drum(0.0075, 0.0085, 0.004, 8), "iron", COLOUR.iron, put(x, y, z));
  return { all, ship, lamps, beam, edge, floor, world, put, place, stand, lamp, thing, nail, some, varied, chance };
}
