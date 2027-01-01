import { CanvasTexture, Color, Group, MathUtils, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector3 } from "three";
import type { Camera, Texture } from "three";
import { penFor } from "@/lib/pen";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { halo } from "@/components/lighthouse/world/life";
import { inHarbour as at } from "@/components/lighthouse/world/places";
import type { Breathe } from "@/components/lighthouse/world/breathe";
import { crateShape } from "./ship";
import type { Shipyard } from "./ship";
import { route, sail } from "./traffic";
import type { Vessel } from "./traffic";
import { FACES, SHORT } from "./cargo";

/** Berths in order of the match: the best ship lies nearest. Wide screens first, then phones. */
export const WIDE: Filled<[number, number]> = [
  [0, 0],
  [-12.6, 4],
  [12.6, 4],
  [-19, 21],
  [19, 21],
  [-6.5, 31],
  [8.5, 36],
  [27, 46],
];
export const TALL: Filled<[number, number]> = [
  [0.4, 1],
  [-3.6, 15],
  [4.2, 32],
  [-22, 9],
  [22, 9],
  [-28, 27],
  [28, 27],
  [-35, 45],
];
/** On a phone only three ships are close by; the others wait out of sight */
const NEARBY = 3;
const CRATES = 6;

export interface Ship {
  slug: string;
  crates: string[];
  rank: number;
}
export interface Harbour {
  load(ships: Ship[]): void;
  choose(slug: string): void;
  group: Group;
  /** Where each ship's name goes, 0 to 1 across the whole picture */
  labels: Map<string, { x: number; y: number; seen: boolean }>;
  /** A phone has its own berths */
  setTall(tall: boolean): void;
  /** Moves the ships on by `step` seconds. Call it with the camera already in place, for the names. */
  update(seconds: number, step: number, camera: Camera): void;
  /** The ship the light should rest on */
  lead(): Vector3 | undefined;
  /** Is anything still under way? */
  busy(): boolean;
  /** Gives back the crate pictures. Those of skills that nobody asks for now are on no ship, so nothing else finds them. */
  dispose(): void;
}

/** A crate's face, drawn once per skill */
function face(skill: string, redraw: () => void): Texture {
  const { canvas, pen: g } = penFor(256);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const crate = () => {
    g.fillStyle = "#c98f4e";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#b67c3e";
    for (let i = 0; i < 4; i++) g.fillRect(0, i * 64 + 60, 256, 5);
    g.lineWidth = 22;
    g.strokeStyle = "#8f5c2b";
    g.strokeRect(11, 11, 234, 234);
    g.fillStyle = "#fffaf0";
    g.beginPath();
    g.roundRect(40, 40, 176, 176, 28);
    g.fill();
  };
  crate();
  if (FACES[skill]) {
    const image = new Image(256, 256);
    image.onload = () => {
      crate();
      g.drawImage(image, 62, 62, 132, 132);
      map.needsUpdate = true;
      redraw();
    };
    image.src = `/icons/${FACES[skill]}.svg`;
  } else {
    const word = SHORT[skill] ?? skill.slice(0, 5);
    g.fillStyle = "#1c2b47";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `700 ${word.length > 3 ? 54 : 78}px -apple-system, "SF Pro Display", Inter, sans-serif`;
    g.fillText(word, 128, 132);
  }
  return map;
}

/** Every project as a ship. They live in the same world as the lighthouse, so there is no camera or light here. */
export async function buildHarbour(build: Shipyard, map: Texture, slugs: string[], breathe: Breathe): Promise<Harbour> {
  const scene = new Group(),
    redraw = () => {
      stir = 0;
    };
  const box = crateShape();
  const faces = new Map<string, MeshStandardMaterial>();
  const material = (skill: string) => {
    let m = faces.get(skill);
    if (!m) {
      const map = face(skill, redraw);
      faces.set(
        skill,
        (m = new MeshStandardMaterial({
          map,
          emissiveMap: map,
          color: new Color(0.2, 0.2, 0.2),
          emissive: new Color(0.7, 0.69, 0.67),
          roughness: 0.9,
          toneMapped: false,
        })),
      );
    }
    return m;
  };
  const make = (slug: string, i: number) => {
    const { group, rock: hullGroup, setSpeed } = build(i),
      glow = halo(map, 11, 0);
    glow.position.set(0, 2.6, 2);
    const crates = Array.from({ length: CRATES }, (_, k) => {
      const crate = new Mesh(box);
      crate.position.set(k % 2 ? 0.78 : -0.78, 1.94, 2.5 - Math.floor(k / 2) * 1.58);
      crate.rotation.y = Math.sin(i * 5 + k * 3) * 0.05;
      crate.castShadow = crate.receiveShadow = true;
      crate.visible = false;
      return crate;
    });
    hullGroup.add(glow, ...crates);
    scene.add(group);
    return {
      slug,
      group,
      rock: hullGroup,
      setSpeed,
      glow,
      crates,
      water: { x: 0, z: 0, vx: 0, vz: 0, goalX: 0, goalZ: 0, turn: 0 } as Vessel,
      seed: i * 1.7,
      wanted: [] as string[],
      since: 0,
      rank: i,
      placed: false,
      label: { x: 0, y: 0, seen: false },
    };
  };
  // One ship at a time, so the page never stops answering
  const fleet: ReturnType<typeof make>[] = [];
  for (const [i, slug] of slugs.entries()) {
    fleet.push(make(slug, i));
    await breathe();
  }

  const waters = fleet.map((f) => f.water);
  let tall = false,
    chosen = "",
    clock = 0,
    given = "",
    waiting = false,
    round = 0;
  /** Seconds since anything here last changed */
  let stir = 0;
  const v = new Vector3();
  const send = () => {
    for (const ship of fleet) {
      const [x, z] = itemAt(tall ? TALL : WIDE, ship.rank),
        w = ship.water;
      w.goalX = x;
      w.goalZ = z;
      // The first time, everyone sails in from open water, already in line
      if (!ship.placed) {
        ship.placed = true;
        w.x = x * 1.5;
        w.z = Math.min(86, z + 34);
      }
    }
    const berths = waters.map((w) => `${w.goalX},${w.goalZ}`).join();
    if (berths === given) return;
    given = berths;
    clock = 0;
    round = 0;
    waiting = !route(waters);
  };

  return {
    group: scene,
    labels: new Map(fleet.map((f) => [f.slug, f.label])),
    load(ships) {
      stir = 0;
      for (const s of ships) {
        const ship = fleet.find((f) => f.slug === s.slug);
        if (!ship) continue;
        ship.rank = s.rank;
        if (ship.wanted.join() !== s.crates.join()) {
          ship.wanted = s.crates;
          ship.since = 0;
          ship.crates.forEach((crate, k) => {
            const skill = s.crates[k];
            crate.visible = false;
            if (skill) crate.material = material(skill);
          });
        }
      }
      send();
    },
    choose(slug) {
      if (slug !== chosen) stir = 0;
      chosen = slug;
    },
    setTall(now) {
      if (now !== tall) {
        tall = now;
        stir = 0;
      }
      send();
    },
    update(seconds, step, camera) {
      if (step) {
        stir += step;
        // Very rarely nobody finds a way through at once. Then all wait, and ask again until there is one.
        if (waiting) {
          waiting = !route(waters, ++round);
          clock = 0;
          stir = 0;
        }
        clock += step;
        sail(waters, clock, step);
      }
      for (const ship of fleet) {
        const w = ship.water,
          far = Math.hypot(w.goalX - w.x, w.goalZ - w.z),
          speed = Math.hypot(w.vx, w.vz);
        const waiting = tall && ship.rank >= NEARBY;
        ship.group.visible = !(waiting && far < 6);
        if (!ship.group.visible) {
          ship.label.seen = false;
          continue;
        }
        // Under way a ship points where it is going; at its berth it turns to show its crates
        const sailing = MathUtils.smoothstep(speed, 0.8, 4);
        const rest = Math.PI + (w.goalX > 2 ? 0.62 : w.goalX < -2 ? -0.62 : 0.5);
        const want = sailing > 0.5 ? Math.atan2(-w.vx, w.vz) : rest;
        w.turn +=
          Math.atan2(Math.sin(want - w.turn), Math.cos(want - w.turn)) *
          (1 - Math.exp(-step * (sailing > 0.5 ? 3.2 : 1.8)));
        const g = ship.group;
        at(w.x, 0, w.z, g.position);
        g.rotation.y = w.turn;
        // The ship rolls; the foam around it stays on the water
        ship.rock.position.y = Math.sin(seconds * 0.9 + ship.seed) * 0.12;
        ship.rock.rotation.set(
          Math.sin(seconds * 0.6 + ship.seed) * 0.02 - sailing * 0.03,
          0,
          Math.sin(seconds * 0.75 + ship.seed) * 0.035,
        );
        ship.setSpeed(speed);
        // Crates land on deck one by one once the ship is nearly in
        if (far < 7) ship.since += step;
        ship.crates.forEach((crate, k) => {
          if (!ship.wanted[k]) return;
          const t = MathUtils.clamp((ship.since - k * 0.16) / 0.42, 0, 1),
            e = 1 - (1 - t) ** 3;
          crate.visible = t > 0;
          crate.position.y = 1.94 + (1 - e) * 3.4;
          crate.scale.setScalar(0.4 + 0.6 * e);
        });
        const shine = (ship.wanted.length ? 0.03 : 0) + (ship.slug === chosen ? 0.09 : 0);
        const color = (ship.glow.material as { color: Color }).color;
        color.setRGB(1, 0.72, 0.4).multiplyScalar(shine);
        const label = ship.label;
        v.copy(g.position).setY(7.1).project(camera);
        label.x = v.x * 0.5 + 0.5;
        label.y = 0.5 - v.y * 0.5;
        label.seen = !waiting && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.1;
      }
    },
    lead: () =>
      (fleet.find((f) => f.slug === chosen && f.group.visible) ?? fleet.find((f) => f.rank === 0))?.group.position,
    busy: () => waiting || stir < 9,
    dispose() {
      faces.forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
    },
  };
}
