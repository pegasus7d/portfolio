import {
  ACESFilmicToneMapping,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Texture } from "three";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { nearer, smooth } from "@/lib/smooth";
import { HARBOUR, MAP, MIDNIGHT, STORM, SUNRISE, rooms } from "@/components/world/course";
import type { Room } from "@/components/world/course";
import { shared } from "./glsl";
import type { Shared } from "./glsl";
import { LAMP_Y, TOP, buildIsland } from "./island";
import { aim, buildBeams, buildGlare, buildSea, buildSky } from "./scenery";
import { buildBirds, buildBoat, buildMist, halo } from "./life";
import { slices } from "./breathe";
import { clear } from "./clear";
import { buildLightning, swell } from "./weather";
import { around, boatAt, cameraAt } from "./way";
import { LOOKOUT, STATIONS, inHarbour, seenFrom, spot } from "./places";
import type { Night } from "./night";
import type { Extra } from "./extras";
import { hourAt, turnSky } from "./extras/hours";

/**
 * Where the camera stands for each scene, what it looks at, and where the
 * lighthouse sits in the frame (x: right, y: up) so the words have room.
 */
interface Shot {
  from: [number, number, number];
  to: [number, number, number];
  shift: [number, number];
  phone: [number, number];
  lens: number;
  /** On a tall screen the words are below, so there the whole tower has to stand above them */ tall?: Pick<
    Shot,
    "from" | "to"
  >;
}
const SHOTS: Filled<Shot> = [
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
const TURN = 18;
/**
 * The words of each result lie beside the tower: 1 right of it, -1 left. The beam on that side then leans away from
 * the viewer (more than 0) or towards them, whichever lifts it above the words from where the camera stands.
 */
const WORDS: Record<number, [side: number, lean: number]> = { 1: [1, -0.4], 2: [-1, 0.35], 3: [1, 0.65] };
/** After the last shot the camera climbs until the island is a mark on a map */
const LEGS = SHOTS.length;
/** How wide the island is, with the foam around it */
const ISLAND = 64;

/**
 * How the camera stands at a rest: where, as an angle around the lighthouse, a distance from it and a height; which
 * way it looks; its lens; and where the middle of the view sits in the frame. The way from one rest to the next is a
 * mix of these numbers, so the camera always goes around the island and never through it.
 */
interface Pose {
  angle: number;
  far: number;
  high: number;
  yaw: number;
  pitch: number;
  lens: number;
  x: number;
  y: number;
}
const mixed = (a: Pose, b: Pose, f: number): Pose => {
  const mix = (k: keyof Pose) => MathUtils.lerp(a[k], b[k], f);
  return {
    angle: mix("angle"),
    far: mix("far"),
    high: a.high * (b.high / a.high) ** f,
    yaw: mix("yaw"),
    pitch: mix("pitch"),
    lens: mix("lens"),
    x: mix("x"),
    y: mix("y"),
  };
};
const down = MathUtils.radToDeg,
  up = MathUtils.degToRad;

/** What a box in this place would be lit by. Everything runs from 0 to 1 unless it says otherwise. */
export interface Light {
  dawn: number;
  storm: number;
  flash: number;
  /** Where the moon or the sun stands: -1 left of the viewer, 1 right */
  side: number;
  /** How the nearest of the two beams passes the viewer: 0 straight at them, -90 far left, 90 far right, in degrees */
  passing: number;
  /** 1 when the viewer looks straight down on the map. There the beam lies in the picture like the hand of a clock. */
  above: number;
  /** Where the lamp is in the frame, and which way each beam points there, as shares of the frame */
  lamp: { x: number; y: number };
  hands: { x: number; y: number }[];
}

/** What has to be seen at a rest, in degrees from the middle of the camera's view: left, right, top and bottom */
type Subject = [number, number, number, number];
/** The lens and the place in the frame that put a subject exactly in the free part of the picture, as large as fits */
function fit([l, r, t, b]: Subject, room: Room, width: number, height: number, widest = 64) {
  const from = (a: number) => Math.tan(up(a)),
    x1 = from(l),
    x2 = from(r),
    y1 = from(b),
    y2 = from(t);
  const lens = MathUtils.clamp(
    2 * down(Math.atan(height / 2 / Math.min((room.wide * width) / (x2 - x1), (room.high * height) / (y2 - y1)))),
    22,
    widest,
  );
  const size = height / 2 / Math.tan(up(lens / 2));
  return {
    lens,
    x: room.x - 0.5 - ((x1 + x2) / 2) * (size / width),
    y: 0.5 - room.y - ((y1 + y2) / 2) * (size / height),
  };
}
const MIDDLE: Room = { x: 0.5, y: 0.5, wide: 0.9, high: 0.5 };

export interface World {
  /** 0 to 1 through the shots and the climb */
  progress: number;
  /** Where the night is, from components/world/course.ts: 0 is the map, 4 is sunrise */
  place: number;
  /** Which of the three projects is on show */
  project: number;
  /** Where the boat is on the map, in metres from the island, and which way it points */
  route: { x: number; z: number; turn: number };
  /** Where the harbour's window is on screen: its middle, and its height, as shares of the frame */
  window: { x: number; y: number; high: number; tall: boolean };
  mood?: "good" | "bad" | undefined;
  /** The chest that holds the resume: is it open now, and has it been found before? */
  chest: { open: boolean; found: boolean };
  /** Where the chest is in the frame, 0 to 1, how wide it is there, and whether it can be seen */
  chestAt: { x: number; y: number; wide: number; seen: boolean };
  /** 0 to 1 while the resume lies open: darker, calmer, and the beam rests on the paper */
  reading: number;
  /** Where the lamp is across the frame, 0 left to 1 right. Beyond that it is out of the picture. */
  lampX(): number;
  /** The place of the tower in the frame, from 0 to 1 in both directions */
  tower(): { left: number; right: number; top: number; bottom: number };
  /** Brings in what the boat meets after the map */
  welcome(night: Night): Promise<void>;
  night(): Night | undefined;
  /** More to look at, once everything else is there. The dearest first. */
  join(extras: Extra[]): Promise<void>;
  /** How many of the extras may be shown, counted from the cheapest */
  extras: number;
  /** What a night place needs to be built with */
  kit: { u: Shared; glow: Texture; shore: Float32Array };
  /** Where the island has to lie at the end of the climb: its middle and width, as shares of the frame's width and height */
  landing: { x: number; y: number; wide: number } | null;
  pointer: { x: number; y: number };
  /** Point the light at a spot in the frame (-1 to 1 each way), or null to let it turn by itself */
  steer: { x: number; y: number } | null;
  /** Things hidden in the sky: which stop they belong to, and where in that view (-1 to 1) */
  hide(spots: { stop: number; x: number; y: number }[]): void;
  /** Where each hidden thing is on screen (0 to 1), and how much light is on it */
  found: { x: number; y: number; light: number; seen: boolean }[];
  resize(width: number, height: number, ratio: number): void;
  render(seconds: number): void;
  /** Called when nothing is drawn for a while. The next render wakes everything. */
  rest(): void;
  /** Is something in view still on its way, so the picture may not rest yet? */
  busy(): boolean;
  /** Where the beam crosses the frame, 0 left to 1 right */
  beamX(): number;
  /** The light of this moment, for the boxes in front of the world. Read after render(). */
  light(): Light;
  dispose(): void;
}

export async function createWorld(canvas: HTMLCanvasElement, options: { phone: boolean }): Promise<World> {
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
  const { group, shore, seenFrom: meadow } = await buildIsland(u, breathe);
  await breathe();
  const { group: lamp, beams } = buildBeams(u);
  lamp.position.copy(u.uLamp.value);
  const { glare, map } = buildGlare();
  glare.position.copy(u.uLamp.value);
  await breathe();
  const boat = buildBoat(u, map);
  boat.position.set(-12, 0, 53);
  boat.rotation.y = 1.15;
  const sea = buildSea(u, shore),
    birds = buildBirds(u, u.uLamp.value),
    mist = buildMist(u, shore);
  scene.add(buildSky(u), sea, group, lamp, glare, boat, birds, mist);
  // Light spilling from the windows
  const cottage = group.getObjectByName("cottage");
  for (const x of [-2.7, 1.5, 3.0]) {
    const light = halo(map, 4.6, 0.55);
    light.position.set(x, 1.75, 2.7);
    cottage?.add(light);
  }
  for (const [t, a] of [
    [0.24, 0.5],
    [0.5, 1.15],
    [0.76, 0.7],
  ] as const) {
    const light = halo(map, 3.4, 0.5),
      r = 3.7 - 1.3 * t;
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

  const path = (points: [number, number, number][]) =>
    new CatmullRomCurve3(
      points.map((p) => new Vector3(...p)),
      false,
      "centripetal",
    );
  const wide = { from: path(SHOTS.map((s) => s.from)), to: path(SHOTS.map((s) => s.to)) },
    upright = { from: path(SHOTS.map((s) => (s.tall ?? s).from)), to: path(SHOTS.map((s) => (s.tall ?? s).to)) };
  const moon = new Vector3(-0.72, 0.42, 0.3).normalize(),
    high = new Vector3(0.5, 0.62, -0.4).normalize(),
    late = new Vector3(-0.5, 0.55, -0.6).normalize();
  const rise = new Vector3(-0.5, 0.085, -0.62).normalize();
  const dark = { sun: new Color(0.55, 0.72, 1), sky: new Color(0.2, 0.32, 0.52), ground: new Color(0.03, 0.04, 0.05) };
  const day = { sun: new Color(1, 0.6, 0.34), sky: new Color(0.62, 0.55, 0.66), ground: new Color(0.25, 0.17, 0.14) };

  const port = {
    sun: new Color(0.84, 0.82, 0.86),
    sky: new Color(0.3, 0.44, 0.7),
    ground: new Color(0.05, 0.06, 0.08),
  };
  let width = 1,
    height = 1,
    night: Night | undefined,
    station = 0,
    storm = 0,
    trouble = 0.78,
    speed = 0;
  const target = new Vector3(),
    toCamera = new Vector3();
  const lean = { x: 0, y: 0 };
  const free = new Vector3(),
    wanted = new Vector3(),
    beam = new Vector3(0, 0, 1);
  let turn = 0.9,
    before = -1,
    hold = 0;

  const end = new Vector3();
  /** On a short phone the words take more of the screen, so the viewer stands further back and the tower goes up, away from them */
  const short = () => (width < height ? Math.max(0, 740 / height - 1) : 0);
  /** Where the middle of a shot sits in the frame */
  const placed = (shot: Shot): [number, number] =>
    width < height ? [shot.phone[0], shot.phone[1] + short() * (shot === SHOTS[0] ? -0.3 : 0.4)] : shot.shift;
  /** The climb: 0 at the last shot, 1 straight above the island, with the island on its mark */
  const climb = (part: number) => {
    const f = smooth(0, 1, part),
      mark = world.landing ?? { x: 0.5, y: 0.45, wide: 0.2 };
    const lens = 40,
      tall = Math.max(120, (ISLAND * height) / (mark.wide * width * 2 * Math.tan(MathUtils.degToRad(lens / 2))));
    // Height grows by the same factor each moment, so the climb feels even. A little to the south keeps north up.
    end.set(0, tall, tall * 0.02);
    const from = camera.position;
    from.set(MathUtils.lerp(from.x, end.x, f), from.y * (end.y / from.y) ** f, MathUtils.lerp(from.z, end.z, f));
    target.multiplyScalar(1 - f);
    const last = itemAt(SHOTS, SHOTS.length - 1),
      [x, y] = placed(last);
    camera.fov = MathUtils.lerp(last.lens, lens, f);
    camera.setViewOffset(
      width,
      height,
      -MathUtils.lerp(x, mark.x - 0.5, f) * width,
      MathUtils.lerp(y, 0.5 - mark.y, f) * height,
      width,
      height,
    );
  };
  /** Puts the camera where it stands for a point on the flight, without any sway */
  const pose = (at: number) => {
    const last = SHOTS.length - 1;
    if (at > last) {
      pose(last);
      climb(at - last);
      return;
    }
    const i = Math.min(Math.floor(at), last - 1);
    // Hold still where there are words, travel in between
    // The head turns first and the body follows, as people do
    // Except at the very start, where the camera sets off with the first bit of scrolling: standing still there feels broken.
    const s = Math.min(1, (at - i) / 0.8),
      f = i === 0 ? 0.5 * s + 2 * s ** 2 - 1.5 * s ** 3 : smooth(0.24, 0.84, at - i),
      look = i === 0 ? f : smooth(0.16, 0.74, at - i);
    const k = (i + f) / last;
    const tall = width < height,
      paths = tall ? upright : wide;
    paths.from.getPoint(k, camera.position);
    paths.to.getPoint((i + look) / last, target);
    if (tall)
      camera.position
        .sub(target)
        .multiplyScalar(1.28 * (1 + short()))
        .add(target);
    const a = itemAt(SHOTS, i),
      b = itemAt(SHOTS, i + 1);
    const [ax, ay] = placed(a),
      [bx, by] = placed(b);
    camera.fov = MathUtils.lerp(a.lens, b.lens, f);
    camera.setViewOffset(
      width,
      height,
      -MathUtils.lerp(ax, bx, f) * width,
      MathUtils.lerp(ay, by, f) * height,
      width,
      height,
    );
  };
  /** The direction of the boat while it passes the three lights, in degrees around the lighthouse */
  const bearing = () => {
    const i = Math.min(STATIONS.length - 2, Math.floor(station));
    return MathUtils.lerp(itemAt(STATIONS, i), itemAt(STATIONS, i + 1), station - i);
  };
  /** The four rests after the map. The map itself is the end of the climb. */
  const rest = (chapter: number): Pose => {
    const tall = width < height;
    if (chapter === MAP) {
      pose(LEGS);
      return {
        angle: 0,
        far: camera.position.z,
        high: camera.position.y,
        yaw: 0,
        pitch: -down(Math.atan2(camera.position.y, camera.position.z)),
        lens: camera.fov,
        x: camera.view ? -camera.view.offsetX / width : 0,
        y: camera.view ? camera.view.offsetY / height : 0,
      };
    }
    if (chapter === MIDNIGHT) {
      const angle = bearing();
      // The lighthouse far away on the left, the project's light on the right, and the boat in front of both
      return {
        angle,
        far: LOOKOUT.far,
        high: 11,
        yaw: angle + LOOKOUT.turned,
        pitch: -4,
        ...fit([-13, 15, 13, -13], rooms[MIDNIGHT] ?? MIDDLE, width, height),
      };
    }
    if (chapter === HARBOUR) {
      const { x, y, high, tall: phone } = world.window;
      // From low down the tower stands clear below the buttons and the ships above the bar.
      // In a low window the viewer stands further back: a wider lens would bend the ships
      const half = Math.tan(up(phone ? 27 : 17.6)) / high,
        back = Math.max(1, half / Math.tan(up(32)));
      const from = inHarbour(0, (phone ? 9.4 : 11) * back, (phone ? -25 : -33) * back, end);
      return {
        angle: 360 + down(Math.atan2(from.x, from.z)),
        far: Math.hypot(from.x, from.z),
        high: from.y,
        yaw: 180,
        pitch: phone ? -8 - 2 * smooth(0.38, 0.31, high) : -8.2,
        lens: 2 * down(Math.atan(half / back)),
        x: x - 0.5,
        y: 0.5 - y,
      };
    }
    if (chapter === STORM) {
      // On a phone the tower and the boat share one picture. On a wide screen the tower is beside the title, and from
      // higher up the boat is seen far below it, under the panel.
      const small = tall || width < 768,
        room = rooms[STORM] ?? MIDDLE;
      return {
        angle: 250,
        far: 190,
        yaw: 250,
        high: small ? 9 : 25,
        pitch: -4,
        ...fit(small ? [-10, 20, 20, -9] : [-7, 7, 12, 0], room, width, height, small ? 78 : undefined),
      };
    }
    // The same picture as at the top of the page, on the other side of the night
    const shot = SHOTS[0],
      k = tall ? 1.28 : 1,
      [x, z] = [shot.from[0] * k, shot.from[2] * k],
      high = shot.to[1] + (shot.from[1] - shot.to[1]) * k,
      far = Math.hypot(x, z),
      angle = 360 + down(Math.atan2(x, z));
    return {
      angle,
      far,
      high,
      yaw: angle,
      pitch: down(Math.atan2(shot.to[1] - high, far)),
      ...fit(
        tall ? [-17, 9, 13, -12] : [-12, 9, 13, -10],
        rooms[SUNRISE] ?? MIDDLE,
        width,
        height,
        tall ? 80 : undefined,
      ),
    };
  };
  /** Puts the camera where it stands for a place in the night */
  const stand = (place: number) => {
    const i = Math.min(SUNRISE - 1, Math.floor(place)),
      f = cameraAt(place - i),
      from = rest(i),
      to = rest(i + 1),
      p = { ...mixed(from, to, f), ...around(LAMP_Y, from, to, f) };
    spot(p.angle, p.far, p.high, camera.position);
    camera.rotation.set(up(p.pitch), up(p.yaw), 0, "YXZ");
    camera.fov = p.lens;
    camera.setViewOffset(width, height, -p.x * width, p.y * height, width, height);
  };
  /** While the resume is open on a wide screen, the picture slides until the lighthouse stands in the free space beside the paper */
  const PAPER = 800;
  const besideThePaper = (much: number) => {
    const { view } = camera,
      margin = (width - PAPER) / 4 / width;
    if (!view || width < 1280) return;
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    end.copy(u.uLamp.value).project(camera);
    if (end.z > 1) return;
    const x = end.x * 0.5 + 0.5,
      y = 0.5 - end.y * 0.5,
      f = smooth(0.72, 1, much);
    camera.setViewOffset(
      width,
      height,
      view.offsetX - ((x < 0.5 ? margin : 1 - margin) - x) * width * f,
      view.offsetY - (MathUtils.clamp(y, 0.24, 0.5) - y) * height * f,
      width,
      height,
    );
  };
  /** The chest is placed by what the viewer sees at sunrise: this far right and down from the middle of their view, and this far away */
  const CHEST = { right: -4.8, down: 7.7, away: 15 };
  const showChest = ({ treasure, chest }: Night) => {
    const p = rest(SUNRISE),
      yaw = up(p.yaw - CHEST.right),
      pitch = up(p.pitch - CHEST.down),
      flat = Math.cos(pitch) * CHEST.away;
    spot(p.angle, p.far, p.high, treasure.position);
    treasure.position.x -= Math.sin(yaw) * flat;
    treasure.position.z -= Math.cos(yaw) * flat;
    treasure.position.y += Math.sin(pitch) * CHEST.away;
    // Turned a little, so its side shows as well
    treasure.rotation.y = yaw + 0.42;
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    end
      .copy(treasure.position)
      .setY(treasure.position.y + chest.mouth)
      .project(camera);
    const at = world.chestAt;
    at.x = end.x * 0.5 + 0.5;
    at.y = 0.5 - end.y * 0.5;
    at.wide =
      1.5 / (2 * Math.tan(up(camera.fov / 2)) * camera.position.distanceTo(treasure.position) * (width / height));
    at.seen = end.z < 1 && at.x > 0.03 && at.x < 0.97 && at.y > 0.08 && at.y < 0.97;
  };
  const lightning = buildLightning();
  /** The one boat: on the map, past the three lights, into harbour, through the storm and home */
  const berth = new Vector3(),
    next = new Vector3();
  const voyage = ({ boat: ship }: Night, place: number, seconds: number, step: number) => {
    const i = Math.min(SUNRISE - 1, Math.floor(place)),
      f = boatAt(place - i);
    const home = { x: world.route.x, z: world.route.z };
    // From above the angle of a boat close to the island means little, so the first leg starts from the chart's last port
    const here = bearing();
    const round = (p: Vector3): [number, number] => [(down(Math.atan2(p.x, p.z)) + 360) % 360, Math.hypot(p.x, p.z)];
    // In harbour it waits beside the picture: cut in half by the edge it looked like a mistake. At sunrise it lies on
    // the open water left of the island, away from the footer's words.
    const dawn = rest(SUNRISE);
    const stops: Filled<[number, number]> = [
      [102, 335],
      round(seenFrom(here, LOOKOUT.far, here + LOOKOUT.turned, 46, -2, end)),
      [182, 162],
      round(seenFrom(250, 190, 250, 42, 7, end)),
      round(seenFrom(dawn.angle, dawn.far, dawn.yaw, 125, -74, end)),
    ];
    const a = itemAt(stops, i),
      b = itemAt(stops, i + 1);
    spot(MathUtils.lerp(a[0], b[0], f), MathUtils.lerp(a[1], b[1], f), 0, next);
    if (i === MAP) next.lerp(end.set(home.x, 0, home.z), 1 - f);
    const moved = step ? next.distanceTo(berth) / step : 0;
    speed = nearer(speed, Math.min(9, moved), 3, step);
    berth.copy(next);
    const g = ship.group,
      under = Math.max(speed, place > 0.4 && place < 1.6 ? 2.4 : place > 2.6 && place < 3.6 ? 3 : 0);
    g.position.copy(berth);
    const chart = world.route.turn;
    // It follows the circle around the lighthouse. On the last leg it turns in towards the island first, then comes home bow first.
    const along = up(
      i === STORM ? MathUtils.lerp(a[0] + 90, 438, smooth(0, 0.45, f)) : MathUtils.lerp(a[0], b[0], f) + 90,
    );
    g.rotation.y = i === MAP ? chart + Math.atan2(Math.sin(along - chart), Math.cos(along - chart)) * f : along;
    // Seen from high above it has to be bigger to be seen at all
    g.scale.setScalar(
      MathUtils.lerp(2.6, i === SUNRISE - 1 ? MathUtils.lerp(1, 0.75, f) : 1, i === MAP ? smooth(0.1, 0.8, place) : 1),
    );
    ship.setSpeed(under);
    // It sits on the same waves the water shows
    const bow = Math.sin(g.rotation.y) * 5,
      side = Math.cos(g.rotation.y) * 5,
      { x, z } = berth;
    const front = swell(u, x + bow, z + side),
      back = swell(u, x - bow, z - side),
      left = swell(u, x + side * 0.5, z - bow * 0.5),
      right = swell(u, x - side * 0.5, z + bow * 0.5);
    ship.rock.position.y = (front + back) / 2 + Math.sin(seconds * 0.9) * 0.12;
    ship.rock.rotation.set(
      -Math.atan2(front - back, 10) + Math.sin(seconds * 0.6) * 0.02,
      0,
      Math.atan2(left - right, 5) * 0.7 + Math.sin(seconds * 0.75) * 0.035,
    );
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
  let extras: { extra: Extra; much: number }[] = [];
  let spots: { stop: number; x: number; y: number }[] = [];
  let places: Vector3[] = [];
  const settle = () => {
    places = spots.map((s) => {
      pose(s.stop);
      camera.lookAt(target);
      return pointAt(s.x, s.y, new Vector3());
    });
  };
  const look = new Vector3(),
    shine = new Vector3(),
    far = new Vector3();

  const world: World = {
    found: [],
    hide(list) {
      spots = list;
      world.found = list.map(() => ({ x: 0, y: 0, light: 0, seen: false }));
      settle();
    },
    progress: 0,
    place: 0,
    project: 0,
    reading: 0,
    chest: { open: false, found: false },
    chestAt: { x: 0.5, y: 1.1, wide: 0, seen: false },
    lampX: () => {
      const v = u.uLamp.value.clone().project(camera);
      return v.z > 1 ? 0.5 : v.x * 0.5 + 0.5;
    },
    tower() {
      const middle = look.set(0, LAMP_Y + 3, 0).project(camera).x * 0.5 + 0.5,
        top = 0.5 - look.y * 0.5,
        bottom = 0.5 - look.set(0, TOP, 0).project(camera).y * 0.5;
      // Four metres to the side of the lamp, as the viewer sees it: a little more than the gallery
      look.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(4).add(u.uLamp.value).project(camera);
      const half = Math.abs(look.x * 0.5 + 0.5 - middle);
      return { left: middle - half, right: middle + half, top, bottom };
    },
    route: { x: 0, z: 0, turn: 0 },
    window: { x: 0.5, y: 0.5, high: 0.5, tall: false },
    kit: { u, glow: map, shore },
    night: () => night,
    extras: Infinity,
    async join(made) {
      for (const extra of made) {
        extra.show(0);
        scene.add(extra.group);
      }
      await renderer.compileAsync(scene, camera);
      extras = made.map((extra) => ({ extra, much: 0 }));
    },
    async welcome(made) {
      // Everything is made ready for the graphics chip before it is shown, or the first look would stutter
      await renderer.compileAsync(made.group, camera, scene);
      scene.add(made.group);
      night = made;
    },
    busy: () =>
      Math.abs(world.project - station) > 0.01 ||
      speed > 0.4 ||
      Boolean(night?.chest.moving(world.chest.open, world.chest.found)) ||
      (world.place > 1.4 && world.place < 2.6 && Boolean(night?.harbour.busy())),
    landing: null,
    pointer: { x: 0, y: 0 },
    steer: null,
    resize(w, h, ratio) {
      width = w;
      height = h;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(u.uRes.value);
      camera.aspect = w / h;
      settle();
    },
    render(seconds) {
      const at = MathUtils.clamp(world.progress, 0, 1) * LEGS,
        { place } = world,
        step = before < 0 ? 0 : Math.min(seconds - before, 0.1);
      const away = place > 0;
      station = nearer(station, world.project, 1.7, step);
      if (away) stand(place);
      else pose(at);
      // On the map everything holds still, or the island would slide off its mark
      const sway = away ? smooth(SUNRISE - 0.6, SUNRISE, place) : 1 - smooth(LEGS - 1, LEGS - 0.4, at);
      lean.x += (world.pointer.x - lean.x) * 0.04;
      lean.y += (world.pointer.y - lean.y) * 0.04;
      camera.position.x += (lean.x * 3 + Math.sin(seconds * 0.23) * 0.35) * sway;
      camera.position.y += (lean.y * 1.4 + Math.sin(seconds * 0.31) * 0.22) * sway;
      camera.position.y = Math.max(camera.position.y, 2.2);
      if (!away) camera.lookAt(target);
      if (place > 2.5 && place < 3.6) {
        // The viewer is at sea as well
        camera.position.y += swell(u, camera.position.x, camera.position.z) * 0.45;
        camera.rotation.z += Math.sin(seconds * 0.62) * 0.014 * storm;
      }
      if (place > HARBOUR && place < STORM) {
        // The first gust leans on the boat before the rain is there
        const gust = place - HARBOUR - 0.12;
        camera.rotation.z -= 0.022 * smooth(0, 0.1, gust) * (1 - smooth(0.1, 0.34, gust));
      }

      if (world.reading > 0) besideThePaper(world.reading);

      // The beam turns by itself until someone takes hold of it, and carries on from where they let go
      if (before < 0) turn += (seconds / TURN) * Math.PI * 2;
      before = seconds;
      const ease = nearer(0, 1, 5, step);
      hold = nearer(hold, world.steer ? 1 : 0, 5, step);
      turn += (step / TURN) * Math.PI * 2 * (1 - hold) * (1 - world.reading);
      // At a result the lamp comes to rest beside the words, and only sways a little
      const stop = Math.round(at),
        words = !away && Math.abs(at - stop) < 0.3 ? WORDS[stop] : undefined;
      if (words && !world.steer) {
        look.set(target.x - camera.position.x, 0, target.z - camera.position.z).normalize();
        const [side, lean] = words,
          aside = Math.cos(lean) * side,
          on = Math.sin(lean);
        const want =
            Math.atan2(-look.z * aside + look.x * on, look.x * aside + look.z * on) + Math.sin(seconds * 0.4) * 0.12,
          far = want - turn;
        turn += (far - Math.PI * Math.round(far / Math.PI)) * (1 - Math.exp(-step * 2.2));
      }
      free.set(Math.sin(turn), -0.022, Math.cos(turn)).normalize();
      // In harbour the light rests on the ship that fits best
      const lead = place > 1.6 && place < 2.4 ? night?.harbour.lead() : undefined;
      if (lead) {
        free.copy(lead).setY(1).sub(u.uLamp.value).normalize();
        turn = Math.atan2(free.x, free.z);
      }
      if (world.reading > 0) {
        // The paper lies in the middle of the screen. The beam comes to the side of it where the lamp stands.
        const lamp = MathUtils.clamp(world.lampX() * 2 - 1, -0.3, 0.3);
        pointAt(lamp, 0.35, wanted).sub(u.uLamp.value).normalize();
        // There are two beams, so half a turn is the most it ever has to go. Its own turning waits, and goes on from there.
        const far = Math.atan2(wanted.x, wanted.z) - turn,
          short = far - Math.PI * Math.round(far / Math.PI),
          a = turn + short * smooth(0, 1, world.reading);
        beam.set(Math.sin(a), -0.022, Math.cos(a)).normalize();
      } else if (world.steer) {
        pointAt(world.steer.x, world.steer.y, wanted).sub(u.uLamp.value).normalize();
        beam.lerp(wanted, ease).normalize();
        turn = Math.atan2(beam.x, beam.z);
      } else beam.lerp(free, before < 0 || (hold < 0.02 && !lead) ? 1 : lead ? ease * 0.4 : ease).normalize();
      u.uTime.value = seconds;
      u.uBeamA.value.copy(beam);
      u.uBeamB.value.copy(beam).negate();
      if (hold < 0.02) u.uBeamB.value.y = beam.y;
      boat.position.y = Math.sin(seconds * 0.9) * 0.14 - 0.12;
      boat.rotation.z = Math.sin(seconds * 0.7) * 0.05;
      boat.rotation.x = Math.sin(seconds * 0.53 + 1) * 0.03;
      for (const { beam, way } of beams) aim(beam, way);

      const lit = smooth(STORM + 0.25, SUNRISE, place),
        docked = smooth(1.2, 1.9, place) * (1 - smooth(2.2, 2.9, place));
      // Rough weather rises on the way there. Then the visitor's own system decides how bad it gets.
      trouble = nearer(trouble, world.mood === "bad" ? 1 : world.mood === "good" ? 0.1 : 0.78, 0.9, step);
      renderer.toneMappingExposure = MathUtils.lerp(1.3, 0.62, world.reading);
      storm =
        trouble *
        (1 - 0.7 * world.reading) *
        smooth(HARBOUR + 0.3, STORM, place) *
        (1 - smooth(STORM + 0.1, SUNRISE - 0.25, place));
      u.uStorm.value = storm;
      u.uFlash.value = lightning(seconds, storm, world.mood === "bad");
      u.uDawn.value = lit;
      // The moon crosses the sky once. It stays out of the view, so its path on the water is never behind the words.
      u.uSun.value
        .lerpVectors(moon, high, smooth(0, 0.6, place))
        .lerp(late, smooth(MIDNIGHT, 1.9, place))
        .lerp(rise, lit)
        .normalize();
      u.uPool.value =
        1 - 0.85 * Math.max(docked, away ? (0.72 + 0.2 * Math.sin(Math.PI * (place % 1))) * (1 - lit) : 0);
      // The shadows are worked out only around what the camera looks at
      sun.target.position.set(0, 0, 0);
      if (docked > 0.3) inHarbour(0, 0, 14, sun.target.position);
      else if (place > 0.5 && place < 3.5) sun.target.position.copy(berth);
      sun.position.copy(u.uSun.value).multiplyScalar(120).add(sun.target.position);
      sun.color.lerpColors(dark.sun, port.sun, docked).lerp(day.sun, lit);
      sun.intensity =
        MathUtils.lerp(MathUtils.lerp(1.15, 2.8, docked) * (1 - storm * 0.4), 4.6, lit) + u.uFlash.value * 0.25;
      fill.color.lerpColors(dark.sky, port.sky, docked).lerp(day.sky, lit);
      fill.groundColor.lerpColors(dark.ground, port.ground, docked).lerp(day.ground, lit);
      fill.intensity =
        MathUtils.lerp(MathUtils.lerp(0.42, 0.9, docked), 0.62, lit) - storm * 0.12 * (1 - lit) + u.uFlash.value * 0.12;

      // The lower half of an upright screen is rock and grass. A little more light from the sky, or nobody sees the camera move
      if (width < height && !away) {
        const more = 1 - smooth(LEGS - 1, LEGS, at);
        fill.intensity *= 1 + 1.1 * more;
        sun.intensity *= 1 + 0.35 * more;
      }

      // Only what is near is drawn. The rings of the sea go with the camera; the waves stay where they are.
      sea.position.set(camera.position.x, 0, camera.position.z);
      const asea = Boolean(night) && (away || at > LEGS - 0.3);
      // From above, the rocks in front of the opening camera would lie on the map like dirt
      meadow(camera.position.distanceTo(u.uLamp.value), away ? place > 0.35 : at < LEGS - 0.3);
      birds.visible = mist.visible = place < 0.6 || place > 3.4;
      boat.visible = !asea;
      if (night) {
        night.boat.group.visible = asea;
        if (asea) voyage(night, place, seconds, step);
        night.lights.forEach((l) => {
          l.visible = place > 0.25 && place < 1.9;
        });
        night.film.show(place > 0.4 && place < 1.6 && station > 1.1);
        night.rain.visible = storm > 0.02;
        night.treasure.visible = place > SUNRISE - 0.75;
        // Its lid moves wherever the visitor is, so it is already ajar when they come by later
        night.chest.update(step, seconds, world.chest.open, world.chest.found, lit);
        if (night.treasure.visible) showChest(night);
        night.harbour.group.visible = place > 1.25 && place < 2.85;
        if (night.harbour.group.visible) {
          camera.updateMatrixWorld();
          camera.updateProjectionMatrix();
          night.harbour.setTall(world.window.tall);
          night.harbour.update(seconds, step, camera);
        }
      }
      turnSky(hourAt(world.progress, place), u.uTurn.value);
      const now = { place, progress: world.progress, seconds, storm, boat: night?.boat.rock, free: rooms[STORM] };
      extras.forEach((e, i) => {
        const goal = extras.length - i <= world.extras ? 1 : 0;
        e.much = Math.abs(goal - e.much) < 0.01 ? goal : nearer(e.much, goal, 2.5, step);
        e.extra.move?.(now);
        e.extra.show(e.much * e.extra.here(now));
      });
      toCamera.copy(camera.position).sub(u.uLamp.value);
      const near = toCamera.length();
      toCamera.divideScalar(near);
      const facing = Math.max(toCamera.dot(u.uBeamA.value), toCamera.dot(u.uBeamB.value), 0);
      glare.scale.setScalar((7 + facing ** 40 * 46) * MathUtils.lerp(1, 0.4, lit) * Math.min(1.1, near / 60 + 0.25));
      renderer.render(scene, camera);
      places.forEach((place, n) => {
        const spot = world.found[n],
          home = spots[n];
        if (!spot || !home) return;
        look.copy(place).project(camera);
        spot.x = look.x * 0.5 + 0.5;
        spot.y = 0.5 - look.y * 0.5;
        // Only near the stop it belongs to, so far-off views stay clean
        spot.seen =
          look.z < 1 && Math.abs(look.x) < 1.1 && Math.abs(look.y) < 1.1 && !away && Math.abs(at - home.stop) < 0.36;
        look.copy(place).sub(u.uLamp.value).normalize();
        spot.light = smooth(0.965, 0.992, Math.max(look.dot(u.uBeamA.value), look.dot(u.uBeamB.value)));
      });
    },
    rest() {
      night?.film.show(false);
    },
    beamX() {
      const v = new Vector3();
      const nearest = toCamera.dot(u.uBeamA.value) > toCamera.dot(u.uBeamB.value) ? u.uBeamA.value : u.uBeamB.value;
      v.copy(u.uLamp.value).addScaledVector(nearest, 42).project(camera);
      return v.z > 1 ? -2 : MathUtils.clamp(v.x * 0.5 + 0.5, -2, 3);
    },
    light() {
      const flat = (v: Vector3) => {
        shine.copy(v).project(camera);
        return { x: shine.x * 0.5 + 0.5, y: 0.5 - shine.y * 0.5 };
      };
      const lamp = flat(u.uLamp.value),
        above = smooth(0.7, 0.95, toCamera.y);
      // The two beams point opposite ways, so half a turn is the same light again
      const off = down(Math.atan2(u.uBeamA.value.x, u.uBeamA.value.z) - Math.atan2(toCamera.x, toCamera.z));
      const hands =
        above > 0
          ? [u.uBeamA.value, u.uBeamB.value].map((b) => {
              const tip = flat(far.copy(u.uLamp.value).addScaledVector(b, 30));
              return { x: tip.x - lamp.x, y: tip.y - lamp.y };
            })
          : [];
      return {
        dawn: u.uDawn.value,
        storm: u.uStorm.value,
        flash: u.uFlash.value,
        above,
        lamp,
        hands,
        side: shine.setFromMatrixColumn(camera.matrixWorld, 0).dot(u.uSun.value),
        passing: off - 180 * Math.round(off / 180),
      };
    },
    dispose() {
      night?.harbour.dispose();
      night?.film.stop();
      clear(scene);
      renderer.dispose();
    },
  };
  await renderer.compileAsync(scene, camera);
  return world;
}
