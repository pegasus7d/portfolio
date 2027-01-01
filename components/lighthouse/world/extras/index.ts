import type { Object3D, Texture } from "three";
import type { Room } from "@/components/world/course";
import type { Breathe } from "@/components/lighthouse/world/breathe";
import type { Shared } from "@/components/lighthouse/world/glsl";
import { buildRealSky } from "./sky";
import { buildSwellLines } from "./swell-lines";
import { buildQuay } from "./quay";
import { buildStorm } from "./storm";
import { buildFlock } from "./flock";

/** What the world is doing at this moment, as far as an extra has to know */
export interface Moment {
  place: number;
  progress: number;
  seconds: number;
  storm: number;
  boat: Object3D | undefined;
  /** An upright screen shows the harbour much narrower */
  tall?: boolean;
  /** The part of the picture without words in the storm, in shares of the screen */
  free?: Room | undefined;
}
/** Something more to look at. The picture is whole without it, so it may leave at any time. */
export interface Extra {
  name: string;
  group: Object3D;
  /** How much of it belongs in the picture here, 0 to 1 */
  here(now: Moment): number;
  move?(now: Moment): void;
  /** It would look wrong if it came in while somebody looks, so it waits until it is out of the picture */
  waits?: boolean;
  /** From 0, not there and not drawn, to 1 */
  show(much: number): void;
}

/** ROUGH BUILD for the owner to choose from. The dearest comes first: it is the first to leave on a slow phone. */
export async function buildExtras(u: Shared, glow: Texture, shore: Float32Array, breathe: Breathe): Promise<Extra[]> {
  const soft = { ...u, uWarm: { value: u.uWarm.value.clone().multiplyScalar(0.16) } } as Shared;
  const storm = buildStorm(u, shore);
  await breathe();
  const sky = buildRealSky(u);
  await breathe();
  const swell = await buildSwellLines(u, breathe),
    quay = await buildQuay(soft, glow, breathe);
  await breathe();
  return [quay, storm, sky, swell, buildFlock(u)];
}
