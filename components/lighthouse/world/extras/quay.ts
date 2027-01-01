import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  TorusGeometry,
  Vector3,
} from "three";
import type { BufferGeometry, Texture } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Breathe } from "@/components/lighthouse/world/breathe";
import type { Shared } from "@/components/lighthouse/world/glsl";
import { PLAIN, surface } from "@/components/lighthouse/world/materials";
import { random } from "@/components/lighthouse/world/noise";
import { inHarbour } from "@/components/lighthouse/world/places";
import type { Extra } from "./index";

const STONE = 0x8a8479,
  DARK = 0x4b4742,
  WOOD = 0x7b5b3e,
  ROPE = 0xa38c6e;
function painted(g: BufferGeometry, hex: number) {
  const flat = g.index ? g.toNonIndexed() : g,
    c = new Color(hex),
    n = flat.getAttribute("position").count,
    colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  flat.setAttribute("color", new BufferAttribute(colors, 3));
  flat.deleteAttribute("uv");
  return flat;
}

/** A lobster pot: a flat floor, three bows of wood, slats along them, and a rope around the mouth */
function pot() {
  const parts = [painted(new BoxGeometry(0.72, 0.07, 1.05), WOOD)];
  for (const z of [-0.5, 0, 0.5])
    parts.push(painted(new TorusGeometry(0.34, 0.028, 4, 8, Math.PI).translate(0, 0.04, z), ROPE));
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI;
    parts.push(
      painted(
        new BoxGeometry(0.06, 0.025, 1.04)
          .rotateZ(a - Math.PI / 2)
          .translate(Math.cos(a) * 0.35, 0.04 + Math.sin(a) * 0.35, 0),
        WOOD,
      ),
    );
  }
  return mergeGeometries(parts);
}

/** All lamps at once: each is a small flame with soft light around it, and always faces the viewer. In each line: where it is, and how wide it shines. */
function lights(lamps: number[][], glow: Texture) {
  const quad = new PlaneGeometry(1, 1),
    g = new InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute("position", quad.getAttribute("position"));
  g.setAttribute("aLamp", new InstancedBufferAttribute(new Float32Array(lamps.flat()), 4));
  const all = new Mesh(
    g,
    new ShaderMaterial({
      uniforms: { uGlow: { value: glow } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `attribute vec4 aLamp; varying vec2 vQ; varying float vWide;
      void main(){ vQ=position.xy; vWide=aLamp.w; vec4 c=modelViewMatrix*vec4(aLamp.xyz,1.); c.xy+=position.xy*aLamp.w; gl_Position=projectionMatrix*c; }`,
      fragmentShader: /* glsl */ `uniform sampler2D uGlow; varying vec2 vQ; varying float vWide;
      void main(){ vec4 soft=texture2D(uGlow,vQ+.5); float flame=smoothstep(.22,.12,length(vQ)*vWide);
        gl_FragColor=vec4(mix(soft.rgb*vec3(.90,.65,.36),vec3(3.,2.,.95),flame),max(soft.a,flame));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  all.frustumCulled = false;
  all.renderOrder = 6;
  return all;
}

/** The walls that make it a harbour: loose stone outside, a flat way on top, a lamp at each end, and what fishermen leave standing. */
export async function buildQuay(soft: Shared, glow: Texture, breathe: Breathe): Promise<Extra> {
  const next = random(83),
    parts: BufferGeometry[] = [],
    lamps: number[][] = [],
    group = new Group(),
    v = new Vector3(),
    ahead = new Vector3();
  const curve = (points: [number, number][]) =>
    new CatmullRomCurve3(
      points.map(([x, d]) => inHarbour(x, 0, d)),
      false,
      "centripetal",
    );
  const walls = [
    curve([
      [25.5, -9],
      [29, 10],
      [39, 34],
      [47, 60],
      [45, 84],
      [34, 101],
    ]),
    curve([
      [-66, 62],
      [-54, 80],
      [-38, 93],
      [-20, 101],
    ]),
  ];
  const lamp = (at: Vector3, high: number, bright: number) => {
    parts.push(
      painted(new CylinderGeometry(0.07, 0.1, high, 6).translate(at.x, at.y + high / 2, at.z), DARK),
      painted(new CylinderGeometry(0.02, 0.26, 0.2, 8).translate(at.x, at.y + high + 0.42, at.z), DARK),
    );
    lamps.push([at.x, at.y + high + 0.18, at.z, 11 * bright]);
  };
  for (const wall of walls) {
    const long = wall.getLength(),
      blocks = Math.round(long / 2.1);
    for (let i = 0; i < blocks; i++) {
      await breathe();
      wall.getPointAt((i + 0.5) / blocks, v);
      wall.getTangentAt((i + 0.5) / blocks, ahead);
      const turn = Math.atan2(ahead.x, ahead.z);
      // Cut blocks on top, no two at quite the same height
      parts.push(
        painted(
          new BoxGeometry(3.3, 2.6, 2.06).rotateY(turn).translate(v.x, 0.55 + (next() - 0.5) * 0.1, v.z),
          next() > 0.5 ? STONE : 0x968f83,
        ),
      );
      for (const side of [-1, 1])
        for (let k = 0; k < 2; k++) {
          const off = side * (2 + k * 1.1 + next() * 0.7),
            size = 0.75 + next() * 0.75;
          parts.push(
            painted(
              new IcosahedronGeometry(size, 0)
                .scale(1, 0.75, 1.1)
                .rotateY(next() * 6)
                .rotateX(next())
                .translate(v.x + Math.cos(turn) * off, 0.75 - k * 0.65, v.z - Math.sin(turn) * off + (next() - 0.5)),
              DARK,
            ),
          );
        }
    }
    wall.getPointAt(0.985, v);
    lamp(v.setY(1.8), 2.7, 1);
  }
  const DECK = 1.86,
    shape = pot();
  // Near the viewer: pots in a stack, a heap of net, a coil of rope, bollards, and the one lamp that lights them
  const put = (g: BufferGeometry, x: number, y: number, d: number, turn: number) => {
    inHarbour(x, DECK + y, d, v);
    parts.push(g.rotateY(turn).translate(v.x, v.y, v.z));
  };
  for (const [x, y, d, turn] of [
    [30.2, 0, 13.6, 0.1],
    [31.1, 0, 13.7, -0.06],
    [30.6, 0.45, 13.6, 0.03],
    [30.5, 0, 14.9, 0.2],
    [31.4, 0, 15, -0.12],
    [30.9, 0.45, 15, 1.5],
    [30.8, 0.9, 14.3, 0.3],
    [33.6, 0, 21.2, 0.5],
    [34.4, 0, 21.5, 0.4],
    [34, 0.45, 21.3, 0.55],
  ] as const)
    put(shape.clone().scale(1.5, 1.5, 1.5), x, y * 1.5, d, turn);
  put(painted(new IcosahedronGeometry(1.3, 2).scale(1.15, 0.5, 0.95), 0x3f4a3f), 32.1, 0.1, 17.6, 0.4);
  for (let i = 0; i < 4; i++)
    put(
      painted(new TorusGeometry(0.6 - i * 0.02, 0.08, 5, 14).rotateX(Math.PI / 2), ROPE),
      29.4,
      0.08 + i * 0.14,
      10.6,
      i,
    );
  for (const [x, d] of [
    [26.6, 2],
    [28, 8.5],
    [30.2, 17.5],
    [34.4, 27],
  ] as const)
    put(painted(new CylinderGeometry(0.3, 0.22, 0.85, 9), 0x2a2c31), x, 0.4, d, 0);
  lamp(inHarbour(31.6, DECK, 12.2, v), 3.6, 1.15);
  await breathe();
  const stone = new Mesh(mergeGeometries(parts), surface(soft, "plain", { vertexColors: true, roughness: 0.9 }, PLAIN));
  stone.receiveShadow = true;
  group.add(stone, lights(lamps, glow));
  let much = 0;
  return {
    name: "quay",
    group,
    here: ({ place }) => (place > 1.25 && place < 2.85 ? 1 : 0),
    waits: true,
    // On an upright screen the end of the wall comes in, or only its lamp would be seen, hanging at the edge
    move: ({ tall }) => {
      group.position.x = tall ? 6 : 0;
    },
    // Stone cannot be half there. It rises out of the water instead, and the lamps are lit at the end.
    show(now) {
      much = now;
      group.visible = much > 0;
      group.position.y = -5 * (1 - much) ** 2;
    },
  };
}
