import {
  ACESFilmicToneMapping, CanvasTexture, Color, DirectionalLight, HemisphereLight, IcosahedronGeometry, MathUtils, Mesh, MeshStandardMaterial,
  PCFShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer, type Material, type Texture,
} from "three";
import { shared, type Shared } from "@/components/lighthouse/world/glsl";
import { ROCK, surface } from "@/components/lighthouse/world/materials";
import { halo } from "@/components/lighthouse/world/life";
import { buildTower } from "@/components/lighthouse/world/island";
import { aim, buildBeams, buildGlare, buildSea, buildSky } from "@/components/lighthouse/world/scenery";
import { slices } from "@/components/lighthouse/world/breathe";
import { crateShape, shipyard } from "./ship";
import { FACES, SHORT } from "./cargo";

/** The harbour lies far from the island that the shared sea reflects, and the camera looks away from it. */
const FAR = 320;
/** x to the right, y up, d away from the viewer */
const at = (x: number, y: number, d: number, out = new Vector3()) => out.set(-x, y, FAR + d);

/** Berths in order of the match: the best ship lies nearest. Wide screens first, then phones. */
const WIDE: [number, number][] = [[0, 0], [-12, 5], [12, 5], [-19, 21], [19, 21], [-6.5, 30], [8, 34], [27, 46]];
const TALL: [number, number][] = [[0.4, 1], [-3.6, 15], [4.2, 32]];
const CRATES = 6;

export interface Ship { slug: string; crates: string[]; rank: number }
export interface Harbour {
  load(ships: Ship[]): void;
  choose(slug: string): void;
  /** Where each ship's name goes, 0 to 1 across the frame */
  labels: Map<string, { x: number; y: number; seen: boolean }>;
  resize(w: number, h: number, ratio: number): void;
  render(seconds: number, still?: boolean): void;
  dispose(): void;
}

/** A crate's face, drawn once per skill */
function face(skill: string, redraw: () => void): Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const crate = () => {
    g.fillStyle = "#c98f4e"; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#b67c3e"; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64 + 60, 256, 5);
    g.lineWidth = 22; g.strokeStyle = "#8f5c2b"; g.strokeRect(11, 11, 234, 234);
    g.fillStyle = "#fffaf0"; g.beginPath(); g.roundRect(40, 40, 176, 176, 28); g.fill();
  };
  crate();
  if (FACES[skill]) {
    const image = new Image(256, 256);
    image.onload = () => { crate(); g.drawImage(image, 62, 62, 132, 132); map.needsUpdate = true; redraw(); };
    image.src = `/icons/${FACES[skill]}.svg`;
  } else {
    const word = SHORT[skill] ?? skill.slice(0, 5);
    g.fillStyle = "#1c2b47"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `700 ${word.length > 3 ? 54 : 78}px -apple-system, "SF Pro Display", Inter, sans-serif`;
    g.fillText(word, 128, 132);
  }
  return map;
}

export async function createHarbour(canvas: HTMLCanvasElement, slugs: string[], redraw: () => void): Promise<Harbour> {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(38, 1, 0.5, 3000);
  const u = shared() as Shared;
  const breathe = slices();
  u.uDawn.value = 0;
  // The moon is behind the viewer, so its path does not wash over the ships
  u.uSun.value.set(-0.5, 0.55, -0.6).normalize();
  // A gentler lamp than the big island's: here it only has to pick out one ship
  u.uWarm.value.multiplyScalar(0.11);

  const { glare, map } = buildGlare();
  // The shafts stay bright while the light they throw on the water is soft
  const beams = buildBeams({ ...u, uWarm: { value: new Color(1, 0.8, 0.52).multiplyScalar(0.75) } } as Shared);
  beams.children[1].visible = false;
  await breathe();
  // The same lighthouse as at the top of the page, on a low rock
  const tower = buildTower(u);
  tower.scale.setScalar(0.86);
  const rock = new Mesh(new IcosahedronGeometry(1, 14), surface(u, "rock", { roughness: 0.95 }, ROCK));
  const rp = rock.geometry.attributes.position, rv = new Vector3();
  for (let i = 0; i < rp.count; i++) {
    rv.fromBufferAttribute(rp, i);
    const k = 1 + 0.16 * Math.sin(rv.x * 5 + 1) * Math.sin(rv.z * 4.3) + 0.09 * Math.sin(rv.x * 11 + rv.y * 9) * Math.sin(rv.z * 12);
    rp.setXYZ(i, rv.x * 15 * k, rv.y * 4.4 * k, rv.z * 11 * k);
  }
  rock.geometry.computeVertexNormals();
  await breathe();
  const moon = new DirectionalLight(new Color(0.6, 0.74, 1), 1.5);
  moon.position.copy(u.uSun.value).multiplyScalar(100);
  // Harbour lights behind the viewer, so the near side of each ship can be read
  const quay = new DirectionalLight(new Color(1, 0.82, 0.6), 1.5);
  quay.position.set(26, 44, FAR - 46);
  quay.target.position.set(0, 0, FAR + 14);
  quay.castShadow = true;
  quay.shadow.mapSize.setScalar(canvas.clientWidth < 640 ? 1024 : 2048);
  Object.assign(quay.shadow.camera, { left: -44, right: 44, top: 40, bottom: -40, near: 10, far: 170 });
  quay.shadow.bias = -0.0005;
  quay.shadow.normalBias = 0.05;
  scene.add(buildSky(u), buildSea(u, new Float32Array(64)), beams, glare, tower, rock, moon, quay, quay.target, new HemisphereLight(new Color(0.3, 0.44, 0.7), new Color(0.05, 0.06, 0.08), 0.9));

  const build = shipyard(u, map), box = crateShape();
  const faces = new Map<string, MeshStandardMaterial>();
  const material = (skill: string) => {
    let m = faces.get(skill);
    if (!m) {
      const map = face(skill, redraw);
      faces.set(skill, (m = new MeshStandardMaterial({ map, emissiveMap: map, color: new Color(0.2, 0.2, 0.2), emissive: new Color(0.7, 0.69, 0.67), roughness: 0.9, toneMapped: false })));
    }
    return m;
  };
  const make = (slug: string, i: number) => {
    const { group, rock: hullGroup, setSpeed } = build(i), glow = halo(map, 11, 0);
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
    return { slug, group, rock: hullGroup, setSpeed, glow, crates, here: new Vector3(), goal: new Vector3(), turn: 0, seed: i * 1.7, wanted: [] as string[], since: 0, rank: i, placed: false };
  };
  // One ship at a time, so the page never stops answering
  const fleet: ReturnType<typeof make>[] = [];
  for (const [i, slug] of slugs.entries()) { fleet.push(make(slug, i)); await breathe(); }

  let width = 1, height = 1, tall = false, before = -1, chosen = "";
  const v = new Vector3(), beam = new Vector3(0, -0.2, -1).normalize(), wantedBeam = new Vector3();
  const stand = () => {
    const [x, d] = tall ? [-13, 96] : [-36, 100];
    at(x, 2.6, d, tower.position);
    at(x, 0, d, rock.position);
    at(x, 2.6 + 22.2 * 0.86, d, u.uLamp.value);
    glare.position.copy(u.uLamp.value);
    beams.position.copy(u.uLamp.value);
  };
  const send = () => {
    for (const ship of fleet) {
      const berth = (tall ? TALL : WIDE)[ship.rank];
      ship.group.visible = berth !== undefined;
      if (berth) at(berth[0], 0, berth[1], ship.goal);
      // The first time, everyone sails in from open water
      if (!ship.placed && berth) { ship.placed = true; at(berth[0] * 2.2, 0, berth[1] + 46, ship.here); }
    }
  };

  const harbour: Harbour = {
    labels: new Map(slugs.map((s) => [s, { x: 0, y: 0, seen: false }])),
    load(ships) {
      for (const s of ships) {
        const ship = fleet.find((f) => f.slug === s.slug);
        if (!ship) continue;
        ship.rank = s.rank;
        if (ship.wanted.join() !== s.crates.join()) {
          ship.wanted = s.crates;
          ship.since = 0;
          ship.crates.forEach((crate, k) => { const skill = s.crates[k]; crate.visible = false; if (skill) crate.material = material(skill); });
        }
      }
      send();
    },
    choose(slug) { chosen = slug; },
    resize(w, h, ratio) {
      width = w; height = h;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      tall = w < 640;
      camera.fov = tall ? 48 : 35;
      stand();
      send();
    },
    render(seconds, still = false) {
      const step = still ? 10 : before < 0 ? 0 : Math.min(0.1, seconds - before);
      before = seconds;
      u.uTime.value = seconds;
      const sway = still ? 0 : Math.sin(seconds * 0.2) * 0.8;
      at(sway, tall ? 14 : 11, tall ? -25 : -33, camera.position);
      camera.lookAt(at(0, tall ? 5.4 : 5.2, tall ? 16 : 12, v));
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      for (const ship of fleet) {
        if (!ship.group.visible) { harbour.labels.get(ship.slug)!.seen = false; continue; }
        const left = v.copy(ship.goal).sub(ship.here), far = left.length();
        // Quick in open water, gentle when mooring
        const move = Math.min(far, Math.max(0.4, far * 1.5) * step);
        if (far > 0.001) ship.here.addScaledVector(left.normalize(), move);
        const sailing = MathUtils.smoothstep(far, 1.5, 8);
        // Moored ships show their side and their crates; moving ships face where they are going
        const rest = Math.PI + (ship.goal.x > 2 ? -0.62 : ship.goal.x < -2 ? 0.62 : 0.5);
        const want = MathUtils.lerp(rest, Math.atan2(left.x, left.z), far > 0.01 ? sailing : 0);
        ship.turn += Math.atan2(Math.sin(want - ship.turn), Math.cos(want - ship.turn)) * (still ? 1 : 1 - Math.exp(-step * 2.6));
        const g = ship.group;
        g.position.copy(ship.here);
        g.rotation.y = ship.turn;
        // The ship rolls; the foam around it stays on the water
        const lively = still ? 0 : 1;
        ship.rock.position.y = lively * Math.sin(seconds * 0.9 + ship.seed) * 0.12;
        ship.rock.rotation.set(lively * (Math.sin(seconds * 0.6 + ship.seed) * 0.02 - sailing * 0.03), 0, lively * Math.sin(seconds * 0.75 + ship.seed) * 0.035);
        ship.setSpeed(step > 0 && !still ? move / step : 0);
        // Crates land on deck one by one once the ship is nearly in
        if (far < 7 || still) ship.since += step;
        ship.crates.forEach((crate, k) => {
          if (!ship.wanted[k]) return;
          const t = MathUtils.clamp((ship.since - k * 0.16) / 0.42, 0, 1), e = 1 - (1 - t) ** 3;
          crate.visible = t > 0;
          crate.position.y = 1.94 + (1 - e) * 3.4;
          crate.scale.setScalar(0.4 + 0.6 * e);
        });
        const shine = (ship.wanted.length ? 0.03 : 0) + (ship.slug === chosen ? 0.09 : 0);
        const color = (ship.glow.material as { color: Color }).color;
        color.setRGB(1, 0.72, 0.4).multiplyScalar(shine);
        const label = harbour.labels.get(ship.slug)!;
        v.copy(g.position).setY(tall ? 7.6 : 7.2).project(camera);
        label.x = v.x * 0.5 + 0.5; label.y = 0.5 - v.y * 0.5;
        label.seen = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.1;
      }
      const lead = fleet.find((f) => f.slug === chosen && f.group.visible) ?? fleet.find((f) => f.rank === 0);
      if (lead) wantedBeam.copy(lead.here).setY(1).sub(u.uLamp.value).normalize();
      beam.lerp(wantedBeam, still ? 1 : 1 - Math.exp(-step * 1.8)).normalize();
      u.uBeamA.value.copy(beam);
      // The second beam goes out to sea, away from the ships
      u.uBeamB.value.set(-beam.x, 0.04, -beam.z).normalize();
      for (const b of beams.children) aim(b, u[b.name].value);
      glare.scale.setScalar(16);
      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse((o) => {
        const mesh = o as Mesh;
        mesh.geometry?.dispose();
        for (const m of ([] as Material[]).concat(mesh.material ?? [])) m.dispose();
      });
      faces.forEach((m) => { m.map?.dispose(); m.dispose(); });
      renderer.dispose();
    },
  };
  await breathe();
  harbour.resize(canvas.clientWidth || width, canvas.clientHeight || height, 1);
  await renderer.compileAsync(scene, camera);
  return harbour;
}
