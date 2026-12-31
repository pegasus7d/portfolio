import {
  ACESFilmicToneMapping, CatmullRomCurve3, Color, DirectionalLight, HemisphereLight, MathUtils, Mesh, PCFShadowMap,
  PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Material,
} from "three";
import { shared, type Shared } from "./glsl";
import { LAMP_Y, buildIsland } from "./island";
import { aim, buildBeams, buildGlare, buildSea, buildSky } from "./scenery";
import { smooth } from "./noise";
import { slices } from "./breathe";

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

export interface World {
  /** 0 to 1 through the shots */
  progress: number;
  dawn: number;
  pointer: { x: number; y: number };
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
  const glare = buildGlare();
  glare.position.copy(u.uLamp.value);
  scene.add(buildSky(u), buildSea(u, shore), group, beams, glare);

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

  const world: World = {
    progress: 0,
    dawn: options.dawn,
    pointer: { x: 0, y: 0 },
    resize(w, h, ratio) {
      width = w; height = h;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
    },
    render(seconds) {
      const last = SHOTS.length - 1;
      const at = MathUtils.clamp(world.progress, 0, 1) * last;
      const i = Math.min(Math.floor(at), last - 1);
      // Hold still where there are words, travel in between
      const f = smooth(0.2, 0.8, at - i);
      const k = (i + f) / last;
      const tall = width < height;
      paths.from.getPoint(k, camera.position);
      paths.to.getPoint(k, target);
      if (tall) camera.position.sub(target).multiplyScalar(1.28).add(target);
      lean.x += (world.pointer.x - lean.x) * 0.04;
      lean.y += (world.pointer.y - lean.y) * 0.04;
      camera.position.x += lean.x * 3 + Math.sin(seconds * 0.23) * 0.35;
      camera.position.y += lean.y * 1.4 + Math.sin(seconds * 0.31) * 0.22;
      camera.position.y = Math.max(camera.position.y, 2.2);
      const a = SHOTS[i], b = SHOTS[i + 1];
      const [ax, ay] = tall ? a.phone : a.shift, [bx, by] = tall ? b.phone : b.shift;
      camera.fov = MathUtils.lerp(a.lens, b.lens, f);
      camera.setViewOffset(width, height, -MathUtils.lerp(ax, bx, f) * width, MathUtils.lerp(ay, by, f) * height, width, height);
      camera.lookAt(target);

      const angle = 0.9 + (seconds / TURN) * Math.PI * 2;
      u.uTime.value = seconds;
      u.uBeamA.value.set(Math.sin(angle), -0.022, Math.cos(angle)).normalize();
      u.uBeamB.value.set(-Math.sin(angle), -0.022, -Math.cos(angle)).normalize();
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
    },
    beamX() {
      const v = new Vector3();
      const beam = toCamera.dot(u.uBeamA.value) > toCamera.dot(u.uBeamB.value) ? u.uBeamA.value : u.uBeamB.value;
      v.copy(u.uLamp.value).addScaledVector(beam, 42).project(camera);
      return v.z > 1 ? -2 : MathUtils.clamp(v.x * 0.5 + 0.5, -2, 3);
    },
    dispose() {
      scene.traverse((o) => {
        const mesh = o as Mesh;
        mesh.geometry?.dispose();
        for (const m of ([] as Material[]).concat(mesh.material ?? [])) m.dispose();
      });
      renderer.dispose();
    },
  };
  await renderer.compileAsync(scene, camera);
  return world;
}
