import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
} from "three";
import { COMMON } from "@/components/lighthouse/world/glsl";
import type { Shared } from "@/components/lighthouse/world/glsl";
import { random } from "@/components/lighthouse/world/noise";
import type { Extra } from "./index";

/** How many birds fly in each group, and where the first of them is: along the way, to the side, and up, in metres */
const SKEINS = [
  [37, 0, 0, 0],
  [23, -46, -26, 11],
  [29, -78, 30, 6],
  [17, -22, 44, 19],
  [31, -128, -6, 15],
  [13, -160, 34, 1],
  [21, -190, -30, 9],
] as const;
/** Seconds from one passing to the next */
const AGAIN = 52;

type Point = [number, number, number];
/** One wing in three triangles, from the body to its tip: x to the side, z to the front */
const WING: Point[] = [
  [0.05, 0, 0.16],
  [0.5, 0, 0.1],
  [0.05, 0, -0.16],
  [0.5, 0, 0.1],
  [0.46, 0, -0.16],
  [0.05, 0, -0.16],
  [0.5, 0, 0.1],
  [0.95, 0, -0.12],
  [0.46, 0, -0.16],
];
const BODY: Point[] = [
  [0, 0.02, 0.72],
  [0.08, 0, 0],
  [-0.08, 0, 0],
  [0.08, 0, 0],
  [0, 0.02, -0.42],
  [-0.08, 0, 0],
];
/** Both wings are the same, one seen in a mirror */
const BIRD = [WING, WING.map(([x, y, z]): Point => [-x, y, z]), BODY];

/** Birds on their way at sunrise, in the long angles that geese fly in. Each one beats its wings a moment after the one before it. */
export function buildFlock(u: Shared): Extra {
  const next = random(61),
    place: number[] = [];
  for (const [count, along, side, up] of SKEINS)
    for (let i = 0; i < count; i++) {
      const arm = i % 2 ? 1 : -1,
        n = Math.ceil(i / 2),
        // One arm is longer than the other, as it nearly always is
        gap = arm > 0 ? 1 : 0.82;
      place.push(
        along - n * 2.5 * gap + (next() - 0.5) * 0.9,
        side + arm * n * 1.75 * gap + (next() - 0.5) * 0.7,
        up + (next() - 0.5) * 0.8,
        n * 0.42 + next() * 0.3,
      );
    }
  const wing = new BufferGeometry();
  wing.setAttribute("position", new BufferAttribute(new Float32Array(BIRD.flat(2)), 3));
  const g = new InstancedBufferGeometry();
  g.setAttribute("position", wing.getAttribute("position"));
  g.setAttribute("aPlace", new InstancedBufferAttribute(new Float32Array(place), 4));
  const since = { value: 0 },
    much = { value: 0 };
  const birds = new Mesh(
    g,
    new ShaderMaterial({
      uniforms: Object.assign({ uSince: since, uMuch: much }, u),
      side: DoubleSide,
      transparent: true,
      vertexShader: /* glsl */ `${COMMON} attribute vec4 aPlace; uniform float uSince; varying vec3 vP;
      void main(){ float t=mod(uSince,${AGAIN}.);
        // From the sea on the side of the sun, past the lamp, and away behind the island
        vec3 way=normalize(vec3(.93,.050,-.30)), side=normalize(vec3(.36,0.,.93));
        float s=aPlace.x+sin(t*.35+aPlace.w)*.5;
        vec3 middle=vec3(-58.,38.,-34.)+way*(t*11.5+s)+side*(aPlace.y+sin(t*.22+s*.030)*3.5)+vec3(0.,aPlace.z+sin(t*.30+s*.045)*2.2,0.);
        float beat=sin(t*13.-aPlace.w*3.1)*.55; vec3 p=position; float x=abs(p.x); p.y+=beat*x*(.55+x*.55);
        vP=middle+(side*p.x+vec3(0.,p.y,0.)+way*p.z)*1.95;
        gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: /* glsl */ `${COMMON} uniform float uMuch; varying vec3 vP;
      void main(){ gl_FragColor=vec4(haze(vec3(.055,.034,.044)+uWarm*beamOn(vP)*.10,vP),uMuch*uDawn);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  birds.frustumCulled = false;
  birds.renderOrder = 2;
  let before = 0;
  return {
    name: "flock",
    group: birds,
    here: ({ place }) => (place > 3.55 ? 1 : 0),
    // It sets off when somebody arrives, so nobody waits for it
    move({ place, seconds, tall }) {
      if (place > 3.55) since.value += Math.min(0.1, Math.max(0, seconds - before));
      // An upright picture is narrow, so there they are already close when somebody comes
      else since.value = tall ? 4 : 0;
      before = seconds;
    },
    show(now) {
      birds.visible = now > 0;
      much.value = now;
    },
  };
}
