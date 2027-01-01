import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
  VideoTexture,
} from "three";
import type { BufferGeometry, Texture } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { itemAt } from "@/lib/list";
import { share } from "@/lib/smooth";
import { shipyard } from "@/components/harbour/ship";
import { buildHarbour } from "@/components/harbour/harbour";
import { buildCottage } from "./island";
import { halo } from "./life";
import { buildChest } from "./chest";
import { PLAIN, ROCK, surface } from "./materials";
import { ridged } from "./noise";
import { LOOKOUT, STATIONS, seenFrom } from "./places";
import { buildRain } from "./weather";
import type { Breathe } from "./breathe";
import type { Shared } from "./glsl";

/**
 * Everything the boat meets after the map. It loads while the visitor is still on the opening flight, so the first
 * words never wait for it.
 */

/** A low rock out at sea, a different one for each seed. The large ones have thousands of points, so it pauses between them. */
async function rock(u: Shared, breathe: Breathe, wide: number, high: number, seed: number, detail = 10, foot = 1) {
  await breathe();
  const g = new IcosahedronGeometry(1, detail),
    p = g.getAttribute("position"),
    v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    if (i % 100 === 0) await breathe();
    v.fromBufferAttribute(p, i);
    const k =
      1 +
      0.16 * Math.sin(v.x * 5 + seed) * Math.sin(v.z * 4.3 + seed) +
      0.09 * Math.sin(v.x * 11 + v.y * 9) * Math.sin(v.z * 12 + seed) +
      (detail > 10 ? 0.16 * (ridged(v.x * 2.2 + seed, v.y * 3.4, v.z * 2.2, 3) - 0.5) : 0);
    // Flat on top, so something can stand there, and `foot` times as wide near the water
    const spread = foot + (1 - foot) * share(v.y * 1.5) ** 0.7;
    p.setXYZ(
      i,
      v.x * wide * k * spread,
      Math.min(v.y * high * k * 1.5, high + 0.12 * Math.sin(v.x * 9) * Math.sin(v.z * 8) * Math.min(1, 6 / detail)),
      v.z * wide * 0.8 * k * spread,
    );
  }
  g.computeVertexNormals();
  const mesh = new Mesh(g, surface(u, "rock", { roughness: 0.95 }, ROCK));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const lit = (r: number, g: number, b: number) => new MeshBasicMaterial({ color: new Color(r, g, b) });

/** One light at sea for each of the three projects, in the order of the tabs */
async function buildLights(u: Shared, map: Texture, breathe: Breathe) {
  const wood = surface(u, "plain", { color: 0x4a3c2e, roughness: 0.9 }, PLAIN);
  const place = async (wide: number, high: number, seed: number) => {
    const g = new Group();
    g.add(await rock(u, breathe, wide, high, seed));
    return g;
  };

  // AI Workspace: a house where somebody is still at work
  const house = await place(11, 2.4, 1),
    home = buildCottage(u);
  home.position.set(0, 2.2, 0);
  home.rotation.y = 0;
  for (const x of [-2.7, 1.5, 3]) {
    const h = halo(map, 6, 0.8);
    h.position.set(x, 1.75, 2.9);
    home.add(h);
  }
  house.add(home);

  // Integrations: many small lights, all joined to one
  const many = await place(4.5, 1.8, 4),
    poles: BufferGeometry[] = [new CylinderGeometry(0.16, 0.24, 9, 8).translate(0, 5.6, 0)],
    bulbs: BufferGeometry[] = [];
  const top = halo(map, 11, 0.9);
  top.position.set(0, 10.4, 0);
  bulbs.push(new IcosahedronGeometry(0.55, 2).translate(0, 10.4, 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3,
      x = Math.cos(a) * 11,
      z = Math.sin(a) * 11;
    poles.push(
      new CylinderGeometry(0.7, 0.9, 0.9, 10).translate(x, 0.2, z),
      new CylinderGeometry(0.06, 0.08, 2.6, 6).translate(x, 1.8, z),
    );
    for (let k = 1; k < 8; k++) {
      const t = k / 8;
      bulbs.push(new IcosahedronGeometry(0.1, 1).translate(x * t, 10 - 7 * t - Math.sin(t * Math.PI) * 1.3, z * t));
    }
    bulbs.push(new IcosahedronGeometry(0.3, 1).translate(x, 3.3, z));
    const h = halo(map, 4, 0.75);
    h.position.set(x, 3.3, z);
    many.add(h);
  }
  const posts = new Mesh(mergeGeometries(poles), wood);
  posts.castShadow = true;
  many.add(top, posts, new Mesh(mergeGeometries(bulbs), lit(3, 2, 0.95)));

  // AI Video Studio: a film shown on a sail, out in the dark
  const film = await place(8, 2, 8),
    frame = new Mesh(
      mergeGeometries([
        new CylinderGeometry(0.14, 0.18, 11, 8).translate(-5.4, 6.6, 0),
        new CylinderGeometry(0.14, 0.18, 11, 8).translate(5.4, 6.6, 0),
        new CylinderGeometry(0.1, 0.1, 11, 8).rotateZ(Math.PI / 2).translate(0, 11.6, 0),
        new BoxGeometry(1.2, 0.9, 1.6).translate(0, 2.6, 5.4),
      ]),
      wood,
    );
  const sail = new Mesh(new PlaneGeometry(10.2, 4.5).translate(0, 9.2, 0), lit(0.2, 0.28, 0.36)),
    beam = halo(map, 17, 0.16);
  beam.position.set(0, 8.4, 0.6);
  frame.castShadow = true;
  film.add(frame, sail, beam);

  const all = [house, many, film];
  all.forEach((g, i) => {
    const bearing = itemAt(STATIONS, i);
    seenFrom(bearing, LOOKOUT.far, bearing + LOOKOUT.turned, 84, 9, g.position);
    // Its front looks out to sea, to the visitor
    g.rotation.y = MathUtils.degToRad(bearing);
  });
  return { lights: all, sail };
}

/**
 * The studio's own film on the sail. It is asked for when the boat comes near, never before, and stands still
 * whenever the world rests. Weak devices and people who want less motion have no world, so they never load it.
 */
function buildFilm(sail: Mesh<BufferGeometry, MeshBasicMaterial>) {
  let video: HTMLVideoElement | undefined,
    showing = false;
  const paint = sail.material;
  return {
    show(on: boolean) {
      if (on === showing) return;
      showing = on;
      if (!on) {
        video?.pause();
        return;
      }
      if (!video) {
        const film = document.createElement("video");
        video = film;
        Object.assign(film, {
          src: "/videos/lighthouse-loop.mp4",
          muted: true,
          loop: true,
          playsInline: true,
          preload: "auto",
        });
        // The plain lit sail stays until there is a first picture
        film.addEventListener(
          "loadeddata",
          () => {
            const map = new VideoTexture(film);
            map.colorSpace = SRGBColorSpace;
            paint.map = map;
            paint.color.setScalar(1.25);
            paint.needsUpdate = true;
          },
          { once: true },
        );
      }
      // Some browsers do not let a film start by itself. Then the sail shows its first picture.
      video.play().catch(() => undefined);
    },
    stop() {
      if (!video) return;
      video.pause();
      video.removeAttribute("src");
      video.load();
      video = undefined;
    },
  };
}

/** How high the ledge is, most of it under water */
const LEDGE = 4;
export async function buildNight(u: Shared, map: Texture, slugs: string[], breathe: Breathe) {
  // The lamp is far away here, so the light it throws on a ship is soft
  const soft = { ...u, uWarm: { value: u.uWarm.value.clone().multiplyScalar(0.16) } } as Shared;
  const build = await shipyard(soft, map, breathe);
  await breathe();
  const boat = build(2);
  boat.group.visible = false;
  await breathe();
  const { lights, sail } = await buildLights(soft, map, breathe);
  await breathe();
  const harbour = await buildHarbour(build, map, slugs, breathe),
    rain = buildRain(u),
    group = new Group();
  group.add(boat.group, ...lights, harbour.group, rain);
  await breathe();
  // The chest stands on a ledge close to the viewer at sunrise. world.ts knows where that is.
  const chest = buildChest({ ...soft, uEdge: { value: 1.25 } } as Shared, map),
    ledge = await rock(soft, breathe, 1.45, LEDGE, 3, 26, 2.5),
    treasure = new Group();
  ledge.position.y = -LEDGE;
  chest.group.position.y = -0.05;
  treasure.add(chest.group, ledge);
  // Boulders that have come off it, so it grows out of the shore
  for (const [x, z, size] of [
    [-3.1, 0.9, 1.5],
    [2.9, 1.4, 1.2],
    [1.7, 2.6, 0.7],
    [-1.9, 2.7, 0.8],
  ] as const) {
    const stone = await rock(soft, breathe, size, size * 0.8, 5 + x, 14);
    stone.position.set(x, -LEDGE + 0.7, z);
    treasure.add(stone);
  }
  treasure.visible = false;
  group.add(treasure);
  // The graphics chip is asked to get ready next, and that takes a moment of its own
  await breathe();
  return { group, boat, lights, harbour, rain, chest, treasure, film: buildFilm(sail) };
}
export type Night = Awaited<ReturnType<typeof buildNight>>;
