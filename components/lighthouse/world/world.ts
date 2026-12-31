import {
  ACESFilmicToneMapping, CatmullRomCurve3, Color, DirectionalLight, HemisphereLight, MathUtils, PCFShadowMap,
  PerspectiveCamera, Scene, Vector3, WebGLRenderer,
} from "three";
import { shared, type Shared } from "./glsl";
import { LAMP_Y, TOP, buildIsland } from "./island";
import { aim, buildBeams, buildGlare, buildSea, buildSky } from "./scenery";
import { buildBirds, buildBoat, buildMist, halo } from "./life";
import { smooth } from "./noise";
import { slices } from "./breathe";
import { clear } from "./clear";

/**
 * Where the camera stands for each scene, what it looks at, and where the
 * lighthouse sits in the frame (x: right, y: up) so the words have room.
 */
interface Shot { from: [number, number, number]; to: [number, number, number]; shift: [number, number]; phone: [number, number]; lens: number }
const SHOTS: Shot[] = [
  { from: [-34, 7, 98], to: [0, 19, 0], shift: [0.25, 0.02], phone: [0.14, -0.21], lens: 36 },
  { from: [44, 10, 46], to: [-2, 17, 0], shift: [-0.2, -0.02], phone: [0, -0.03], lens: 42 },
  { from: [17, 38, 21], to: [0, 33, 0], shift: [0.22, 0.02], phone: [0, 0.1], lens: 44 },
  { from: [-31, 50, 40], to: [0, 24, -8], shift: [-0.22, 0.04], phone: [0, 0.08], lens: 46 },
];
const TURN = 18;
/** After the last shot the camera climbs until the island is a mark on a map */
const LEGS = SHOTS.length;
/** How wide the island is, with the foam around it */
const ISLAND = 64;

export interface World {
  /** 0 to 1 through the shots and the climb */
  progress: number;
  /** Where the island has to lie at the end of the climb: its middle and width, as shares of the frame's width and height */
  landing: { x: number; y: number; wide: number } | null;
  dawn: number;
  pointer: { x: number; y: number };
  /** Point the light at a spot in the frame (-1 to 1 each way), or null to let it turn by itself */
  steer: { x: number; y: number } | null;
  /** Things hidden in the sky: which stop they belong to, and where in that view (-1 to 1) */
  hide(spots: { stop: number; x: number; y: number }[]): void;
  /** Where each hidden thing is on screen (0 to 1), and how much light is on it */
  found: { x: number; y: number; light: number; seen: boolean }[];
  resize(width: number, height: number, ratio: number): void;
  render(seconds: number): void;
  /** Where the beam crosses the frame, 0 left to 1 right */
  beamX(): number;
  dispose(): void;
}

export async function createWorld(canvas: HTMLCanvasElement, options: { phone: boolean; dawn: number }): Promise<World> {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.5, 3000);
  const u = shared() as Shared;
  u.uLamp.value.set(0, LAMP_Y, 0);

  const breathe = slices();
  await breathe();
  const { group, shore } = await buildIsland(u, breathe);
  await breathe();
  const beams = buildBeams(u);
  beams.position.copy(u.uLamp.value);
  const { glare, map } = buildGlare();
  glare.position.copy(u.uLamp.value);
  await breathe();
  const boat = buildBoat(u, map);
  boat.position.set(-12, 0, 53);
  boat.rotation.y = 1.15;
  scene.add(buildSky(u), buildSea(u, shore), group, beams, glare, boat, buildBirds(u, u.uLamp.value), buildMist(u, shore));
  // Light spilling from the windows
  const cottage = group.getObjectByName("cottage");
  for (const x of [-2.7, 1.5, 3.0]) {
    const light = halo(map, 4.6, 0.55);
    light.position.set(x, 1.75, 2.7);
    cottage?.add(light);
  }
  for (const [t, a] of [[0.24, 0.5], [0.5, 1.15], [0.76, 0.7]] as const) {
    const light = halo(map, 3.4, 0.5), r = 3.7 - 1.3 * t;
    light.position.set(Math.cos(a) * r, TOP + t * 19, Math.sin(a) * r);
    scene.add(light);
  }

  const sun = new DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(options.phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 10, far: 260 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.12;
  const fill = new HemisphereLight(0xffffff, 0x000000, 1);
  scene.add(sun, sun.target, fill);

  const paths = {
    from: new CatmullRomCurve3(SHOTS.map((s) => new Vector3(...s.from)), false, "centripetal"),
    to: new CatmullRomCurve3(SHOTS.map((s) => new Vector3(...s.to)), false, "centripetal"),
  };
  const moon = new Vector3(-0.72, 0.42, 0.3).normalize();
  const rise = new Vector3(-0.5, 0.085, -0.62).normalize();
  const night = { sun: new Color(0.55, 0.72, 1), sky: new Color(0.20, 0.32, 0.52), ground: new Color(0.03, 0.04, 0.05) };
  const day = { sun: new Color(1, 0.60, 0.34), sky: new Color(0.62, 0.55, 0.66), ground: new Color(0.25, 0.17, 0.14) };

  let width = 1, height = 1, lit = -1;
  const target = new Vector3(), toCamera = new Vector3();
  const lean = { x: 0, y: 0 };
  const free = new Vector3(), wanted = new Vector3(), beam = new Vector3(0, 0, 1);
  let turn = 0.9, before = -1, hold = 0;

  const end = new Vector3();
  /** The climb: 0 at the last shot, 1 straight above the island, with the island on its mark */
  const climb = (part: number) => {
    const f = smooth(0, 1, part), mark = world.landing ?? { x: 0.5, y: 0.45, wide: 0.2 };
    const lens = 40, tall = Math.max(120, (ISLAND * height) / (mark.wide * width * 2 * Math.tan(MathUtils.degToRad(lens / 2))));
    // Height grows by the same factor each moment, so the climb feels even. A little to the south keeps north up.
    end.set(0, tall, tall * 0.02);
    const from = camera.position;
    from.set(MathUtils.lerp(from.x, end.x, f), from.y * (end.y / from.y) ** f, MathUtils.lerp(from.z, end.z, f));
    target.multiplyScalar(1 - f);
    const last = SHOTS[SHOTS.length - 1], [x, y] = width < height ? last.phone : last.shift;
    camera.fov = MathUtils.lerp(last.lens, lens, f);
    camera.setViewOffset(width, height, -MathUtils.lerp(x, mark.x - 0.5, f) * width, MathUtils.lerp(y, 0.5 - mark.y, f) * height, width, height);
  };
  /** Puts the camera where it stands for a point on the flight, without any sway */
  const pose = (at: number) => {
    const last = SHOTS.length - 1;
    if (at > last) { pose(last); climb(at - last); return; }
    const i = Math.min(Math.floor(at), last - 1);
    // Hold still where there are words, travel in between
    const f = smooth(0.2, 0.8, at - i);
    const k = (i + f) / last;
    const tall = width < height;
    paths.from.getPoint(k, camera.position);
    paths.to.getPoint(k, target);
    if (tall) camera.position.sub(target).multiplyScalar(1.28).add(target);
    const a = SHOTS[i], b = SHOTS[i + 1];
    const [ax, ay] = tall ? a.phone : a.shift, [bx, by] = tall ? b.phone : b.shift;
    camera.fov = MathUtils.lerp(a.lens, b.lens, f);
    camera.setViewOffset(width, height, -MathUtils.lerp(ax, bx, f) * width, MathUtils.lerp(ay, by, f) * height, width, height);
  };
  /** The point on a line of sight that sits a little nearer than the tower. The beam aims at the same point. */
  const pointAt = (x: number, y: number, out: Vector3) => {
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    out.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    toCamera.copy(camera.position).sub(u.uLamp.value).setY(0);
    const away = toCamera.length();
    toCamera.divideScalar(away);
    return out.multiplyScalar((-away / Math.min(-0.2, out.dot(toCamera))) * 0.78).add(camera.position);
  };
  let spots: { stop: number; x: number; y: number }[] = [];
  let places: Vector3[] = [];
  const settle = () => {
    places = spots.map((s) => { pose(s.stop); camera.lookAt(target); return pointAt(s.x, s.y, new Vector3()); });
  };
  const look = new Vector3();

  const world: World = {
    found: [],
    hide(list) { spots = list; world.found = list.map(() => ({ x: 0, y: 0, light: 0, seen: false })); settle(); },
    progress: 0,
    landing: null,
    dawn: options.dawn,
    pointer: { x: 0, y: 0 },
    steer: null,
    resize(w, h, ratio) {
      width = w; height = h;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      settle();
    },
    render(seconds) {
      const at = MathUtils.clamp(world.progress, 0, 1) * LEGS;
      pose(at);
      // On the map everything holds still, or the island would slide off its mark
      const sway = 1 - smooth(LEGS - 1, LEGS - 0.4, at);
      lean.x += (world.pointer.x - lean.x) * 0.04;
      lean.y += (world.pointer.y - lean.y) * 0.04;
      camera.position.x += (lean.x * 3 + Math.sin(seconds * 0.23) * 0.35) * sway;
      camera.position.y += (lean.y * 1.4 + Math.sin(seconds * 0.31) * 0.22) * sway;
      camera.position.y = Math.max(camera.position.y, 2.2);
      camera.lookAt(target);

      // The beam turns by itself until someone takes hold of it, and carries on from where they let go
      const step = before < 0 ? 0 : Math.min(seconds - before, 0.1);
      if (before < 0) turn += (seconds / TURN) * Math.PI * 2;
      before = seconds;
      const ease = 1 - Math.exp(-step * 5);
      hold += ((world.steer ? 1 : 0) - hold) * ease;
      turn += (step / TURN) * Math.PI * 2 * (1 - hold);
      free.set(Math.sin(turn), -0.022, Math.cos(turn)).normalize();
      if (world.steer) {
        pointAt(world.steer.x, world.steer.y, wanted).sub(u.uLamp.value).normalize();
        beam.lerp(wanted, ease).normalize();
        turn = Math.atan2(beam.x, beam.z);
      } else beam.lerp(free, before < 0 || hold < 0.02 ? 1 : ease).normalize();
      u.uTime.value = seconds;
      u.uBeamA.value.copy(beam);
      u.uBeamB.value.copy(beam).negate();
      if (hold < 0.02) u.uBeamB.value.y = beam.y;
      boat.position.y = Math.sin(seconds * 0.9) * 0.14 - 0.12;
      boat.rotation.z = Math.sin(seconds * 0.7) * 0.05;
      boat.rotation.x = Math.sin(seconds * 0.53 + 1) * 0.03;
      for (const beam of beams.children) aim(beam, u[beam.name].value);

      if (lit !== world.dawn) {
        lit = world.dawn;
        u.uDawn.value = lit;
        u.uSun.value.lerpVectors(moon, rise, lit).normalize();
        sun.position.copy(u.uSun.value).multiplyScalar(120);
        sun.color.lerpColors(night.sun, day.sun, lit);
        sun.intensity = MathUtils.lerp(1.15, 4.6, lit);
        fill.color.lerpColors(night.sky, day.sky, lit);
        fill.groundColor.lerpColors(night.ground, day.ground, lit);
        fill.intensity = MathUtils.lerp(0.42, 0.62, lit);
      }
      toCamera.copy(camera.position).sub(u.uLamp.value);
      const near = toCamera.length();
      toCamera.divideScalar(near);
      const facing = Math.max(toCamera.dot(u.uBeamA.value), toCamera.dot(u.uBeamB.value), 0);
      glare.scale.setScalar((7 + facing ** 40 * 46) * MathUtils.lerp(1, 0.4, world.dawn) * Math.min(1.1, near / 60 + 0.25));
      renderer.render(scene, camera);
      places.forEach((place, n) => {
        const spot = world.found[n];
        look.copy(place).project(camera);
        spot.x = look.x * 0.5 + 0.5;
        spot.y = 0.5 - look.y * 0.5;
        // Only near the stop it belongs to, so far-off views stay clean
        spot.seen = look.z < 1 && Math.abs(look.x) < 1.1 && Math.abs(look.y) < 1.1 && Math.abs(at - spots[n].stop) < 0.36;
        look.copy(place).sub(u.uLamp.value).normalize();
        spot.light = smooth(0.965, 0.992, Math.max(look.dot(u.uBeamA.value), look.dot(u.uBeamB.value)));
      });
    },
    beamX() {
      const v = new Vector3();
      const nearest = toCamera.dot(u.uBeamA.value) > toCamera.dot(u.uBeamB.value) ? u.uBeamA.value : u.uBeamB.value;
      v.copy(u.uLamp.value).addScaledVector(nearest, 42).project(camera);
      return v.z > 1 ? -2 : MathUtils.clamp(v.x * 0.5 + 0.5, -2, 3);
    },
    dispose() {
      clear(scene);
      renderer.dispose();
    },
  };
  await renderer.compileAsync(scene, camera);
  return world;
}
