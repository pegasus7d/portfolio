import {
  AdditiveBlending,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  Mesh,
  PlaneGeometry,
  RGFormat,
  ShaderMaterial,
  Vector2,
} from "three";
import { smooth } from "@/lib/smooth";
import { TALL } from "@/components/play/chart";
import type { Breathe } from "@/components/lighthouse/world/breathe";
import { COMMON } from "@/components/lighthouse/world/glsl";
import type { Shared } from "@/components/lighthouse/world/glsl";
import type { Extra } from "./index";

/** The water the map shows, in metres around the lighthouse, and how fine the swell is worked out */
const WEST = -210,
  NORTH = -480,
  CELL = 5,
  COLS = 190,
  ROWS = 156;
/** Where the swell comes from: the south, and a little from the west */
const WAY = new Vector2(0.38, -0.925).normalize();
/** Metres for each step of the chart, as in lantern.ts */
const METRES = 64 / (TALL.w * 0.22);

/**
 * How long the swell takes to each place. Waves are slower where the water is shallow, so they turn towards every island and close
 * again behind it. This is Fermat's rule for the shortest time, swept over the map a few times until nothing changes.
 */
async function arrival(breathe: Breathe) {
  const [ox, oz] = TALL.ports[0],
    isles = TALL.ports.map(([x, z], i) => ({ x: (x - ox) * METRES, z: (z - oz) * METRES, r: i ? 15 : 34 }));
  const n = COLS * ROWS,
    time = new Float32Array(n).fill(1e6),
    slow = new Float32Array(n),
    near = new Float32Array(n);
  const plain = (x: number, z: number) => x * WAY.x + z * WAY.y;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const x = WEST + c * CELL,
        z = NORTH + r * CELL,
        i = r * COLS + c;
      const off = Math.min(...isles.map((s) => Math.hypot(s.x - x, s.z - z) - s.r));
      near[i] = off;
      slow[i] = off < 0 ? 12 : 1 / (0.42 + 0.58 * smooth(0, 75, off));
      // It comes in over the south and the west side, still straight
      if (r === ROWS - 1 || c === 0) time[i] = plain(x, z);
    }
  const at = (r: number, c: number) => (r < 0 || c < 0 || r >= ROWS || c >= COLS ? 1e6 : (time[r * COLS + c] ?? 1e6));
  for (let sweep = 0; sweep < 8; sweep++) {
    await breathe();
    for (let j = 0; j < ROWS; j++)
      for (let k = 0; k < COLS; k++) {
        const r = sweep & 1 ? j : ROWS - 1 - j,
          c = sweep & 2 ? COLS - 1 - k : k,
          i = r * COLS + c;
        const a = Math.min(at(r, c - 1), at(r, c + 1)),
          b = Math.min(at(r - 1, c), at(r + 1, c)),
          f = CELL * (slow[i] ?? 1);
        const t = Math.abs(a - b) >= f ? Math.min(a, b) + f : (a + b + Math.sqrt(2 * f * f - (a - b) ** 2)) / 2;
        if (t < at(r, c)) time[i] = t;
      }
  }
  const data = new Uint16Array(n * 2);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c,
        dx = at(r, Math.min(COLS - 1, c + 1)) - at(r, Math.max(0, c - 1)),
        dz = at(Math.min(ROWS - 1, r + 1), c) - at(Math.max(0, r - 1), c);
      const straight = (dx * WAY.x + dz * WAY.y) / (Math.hypot(dx, dz) || 1),
        off = near[i] ?? 0;
      // Higher where it slows down, lower where it had to turn, and nothing on land
      const high =
        (0.55 + 1.1 * (1 - smooth(0, 60, off))) * (0.3 + 0.7 * smooth(0.2, 1, straight)) * smooth(-2, 5, off);
      data[i * 2] = DataUtils.toHalfFloat(at(r, c) - plain(WEST + c * CELL, NORTH + r * CELL));
      data[i * 2 + 1] = DataUtils.toHalfFloat(high);
    }
  const map = new DataTexture(data, COLS, ROWS, RGFormat, HalfFloatType);
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export async function buildSwellLines(u: Shared, breathe: Breathe): Promise<Extra> {
  const wide = (COLS - 1) * CELL,
    high = (ROWS - 1) * CELL,
    much = { value: 0 };
  const lines = new Mesh(
    new PlaneGeometry(wide, high).rotateX(-Math.PI / 2).translate(WEST + wide / 2, 0.4, NORTH + high / 2),
    new ShaderMaterial({
      uniforms: Object.assign({ uLate: { value: await arrival(breathe) }, uMuch: much }, u),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec3 vP; uniform sampler2D uLate; uniform float uMuch; uniform vec2 uRes;
      void main(){ vec2 m=(vP.xz-vec2(${WEST}.,${NORTH}.))/vec2(${wide}.,${high}.);
        vec2 s=texture2D(uLate,m).rg; float t=s.r+dot(vP.xz,vec2(${WAY.x.toFixed(4)},${WAY.y.toFixed(4)}));
        // Two swells of nearly the same length, so they come in groups, as real ones do
        float a=sin(t*.46-uTime*.72), b=sin(t*.39-uTime*.66+vn(vP.xz*.012)*2.);
        float crest=pow(max(.5+.5*(a*.62+b*.38),0.),7.);
        float edge=smoothstep(0.,.09,m.x)*smoothstep(1.,.9,m.x)*smoothstep(0.,.1,m.y)*smoothstep(1.,.92,m.y);
        // The title and the words under it are at the top of the screen. Behind them the water is nearly still
        float words=mix(.12,1.,smoothstep(.20,.36,1.-gl_FragCoord.y/uRes.y));
        float broken=.45+.75*vn(vP.xz*vec2(.05,.09)+uTime*.05);
        gl_FragColor=vec4((vec3(.039,.062,.089)*crest*broken*s.g+uWarm*beamOn(vP)*crest*.03)*edge*words*uMuch*(1.-uDawn),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  lines.renderOrder = 2;
  let strength = 1;
  return {
    name: "swell",
    group: lines,
    here: ({ place, progress }) => (place > 0 ? 1 - smooth(0.1, 0.4, place) : smooth(0.84, 0.98, progress)),
    // The ports and the route come first. A wide screen shows much more water around them, so there each line has to be quieter
    move: ({ tall }) => {
      strength = tall ? 0.75 : 0.6;
    },
    show(now) {
      lines.visible = now > 0;
      much.value = now * strength;
    },
  };
}
