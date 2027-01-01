import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import type { Texture } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { itemAt, pairs } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { COMMON } from "@/components/lighthouse/world/glsl";
import type { Shared } from "@/components/lighthouse/world/glsl";
import { surface } from "@/components/lighthouse/world/materials";
import { halo } from "@/components/lighthouse/world/life";
import type { Breathe } from "@/components/lighthouse/world/breathe";
import { COAT } from "@/components/lighthouse/world/paints";

const { lerp, clamp, smoothstep } = MathUtils;
const STERN = -5.6,
  BOW = 6.2;
/** Half the width of the deck, and the height of the hull's edge, along the ship */
const beam = (z: number) => {
  const t = clamp(z / BOW, 0, 1),
    s = clamp(-z / -STERN, 0, 1);
  return 2.05 * Math.sqrt(Math.max(0, 1 - t ** 2.6)) * (1 - 0.16 * s ** 2.4);
};
const edge = (z: number) => 1.5 + 1.35 * clamp(z / BOW, 0, 1) ** 2.1 + 0.28 * clamp(-z / -STERN, 0, 1) ** 2;
const DECK = 1.02;

function tint(g: BufferGeometry, hex: number | ((x: number, y: number, z: number) => number)) {
  const flat = g.index ? g.toNonIndexed() : g,
    p = flat.getAttribute("position"),
    colors = new Float32Array(p.count * 3),
    c = new Color();
  for (let i = 0; i < p.count; i++) {
    c.set(typeof hex === "number" ? hex : hex(p.getX(i), p.getY(i), p.getZ(i)));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  flat.setAttribute("color", new BufferAttribute(colors, 3));
  flat.deleteAttribute("uv");
  return flat;
}

/** The hull as a skin over ribs: narrow and deep at the waterline, flaring out to the deck, sharp at the bow */
function hull(paint: number) {
  const ribs = 44,
    level = 0.41,
    rows = [-0.95, -0.55, -0.2, 0.1, 0.24, 0.25, 0.4, level, 0.62, 0.86, 1];
  const point = (i: number, row: number, side: number) => {
    const z = lerp(STERN, BOW, i / ribs),
      b = beam(z),
      top = edge(z);
    // The first rows sit at fixed heights so the painted waterline is level; the rest follow the edge
    const y = row <= level ? row : lerp(level, top, (row - level) / (1 - level));
    const up = clamp((y + 0.95) / (top + 0.95), 0, 1),
      lean = z > 0 ? (z / BOW) ** 1.6 : 0;
    const wide = b * lerp(lerp(0.42, 0.86, Math.sqrt(up)), 1, up ** (1 + lean * 1.8));
    // The stem leans forward
    return [side * wide, y, z - (1 - up) * 1.15 * lean - (1 - up) * -0.35 * clamp(-z / 6, 0, 1)];
  };
  const at: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => at.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const side of [1, -1])
    for (let i = 0; i < ribs; i++)
      for (const [low, high] of pairs(rows)) {
        const a = point(i, low, side),
          b = point(i + 1, low, side),
          c = point(i + 1, high, side),
          d = point(i, high, side);
        if (side > 0) quad(a, d, c, b);
        else quad(a, b, c, d);
      }
  for (const [low, high] of pairs(rows))
    quad(point(0, low, 1), point(0, low, -1), point(0, high, -1), point(0, high, 1));
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  // Smooth along the ship, from the shape itself
  const p = g.getAttribute("position"),
    normals = new Float32Array(p.count * 3),
    n = new Vector3();
  for (let i = 0; i < p.count; i += 3) {
    const a = new Vector3().fromBufferAttribute(p, i),
      b = new Vector3().fromBufferAttribute(p, i + 1),
      c = new Vector3().fromBufferAttribute(p, i + 2);
    n.copy(b).sub(a).cross(c.sub(a)).normalize();
    for (let k = 0; k < 3; k++) normals.set([n.x, n.y, n.z], (i + k) * 3);
  }
  const sum = new Map<string, Vector3>(),
    key = (i: number) => `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) < STERN + 0.4) continue;
    const k = key(i),
      s = sum.get(k) ?? new Vector3();
    sum.set(k, s.add(n.fromArray(normals, i * 3)));
  }
  for (let i = 0; i < p.count; i++) {
    const s = sum.get(key(i));
    if (s) {
      n.copy(s).normalize();
      normals.set([n.x, n.y, n.z], i * 3);
    }
  }
  g.setAttribute("normal", new BufferAttribute(normals, 3));
  return tint(g, (_x, y) => (y < 0.245 ? 0x6d2a22 : y < 0.405 ? 0xd9d2c2 : paint));
}

/** The inside of the hull's edge and the deck floor */
function inside() {
  const at: number[] = [],
    n = 40;
  for (let i = 0; i < n; i++) {
    const z0 = lerp(STERN + 0.12, BOW - 0.35, i / n),
      z1 = lerp(STERN + 0.12, BOW - 0.35, (i + 1) / n),
      a = beam(z0) - 0.13,
      b = beam(z1) - 0.13;
    const f0 = DECK + Math.max(0, edge(z0) - 1.75) * 0.7,
      f1 = DECK + Math.max(0, edge(z1) - 1.75) * 0.7;
    at.push(-a, f0, z0, a, f0, z0, b, f1, z1, -a, f0, z0, b, f1, z1, -b, f1, z1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  g.computeVertexNormals();
  // Facing up whichever way the triangles were wound
  const m = g.getAttribute("normal");
  for (let i = 0; i < m.count; i++) if (m.getY(i) < 0) m.setXYZ(i, -m.getX(i), -m.getY(i), -m.getZ(i));
  return tint(g, 0x8a6a48);
}
/** An invisible lid over the inside of the hull. The ship is drawn first, then the lid, then the sea: so waves never show inside. */
function lid() {
  const at: number[] = [],
    n = 30,
    rib = (i: number) => {
      const z = lerp(STERN + 0.05, BOW - 0.1, i / n);
      return { z, x: beam(z) - 0.06, y: edge(z) };
    };
  for (let i = 0; i < n; i++) {
    const a = rib(i),
      b = rib(i + 1);
    at.push(-a.x, a.y, a.z, b.x, b.y, b.z, a.x, a.y, a.z, -a.x, a.y, a.z, -b.x, b.y, b.z, b.x, b.y, b.z);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  return g;
}
function tube(points: [number, number, number][], r: number, hex: number, steps = 24) {
  return tint(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), steps, r, 6), hex);
}
/** A straight thin rod between two points */
function rod(a: [number, number, number], b: [number, number, number], r: number, hex: number) {
  const from = new Vector3(...a),
    to = new Vector3(...b),
    g = new CylinderGeometry(r, r, from.distanceTo(to), 6);
  const mesh = new Mesh(g);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize());
  mesh.updateMatrix();
  return tint(g.applyMatrix4(mesh.matrix), hex);
}
const block = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, r = 0.05) =>
  tint(new RoundedBoxGeometry(w, h, d, 2, r).translate(x, y, z), hex);

const STEEL = 0x3a3f48,
  DARK = 0x1c1f25,
  CREAM = 0xe6dfcf,
  BUFF = 0xb8854a,
  RAIL = 0xc9ccd2,
  MAST = 0x8d6a42;

/** Everything bolted to the deck. Shared by the whole fleet. */
async function fittings(breathe: Breathe) {
  const parts: BufferGeometry[] = [];
  // Capping rail along both edges, and an iron railing at the bow
  for (const s of [1, -1]) {
    await breathe();
    parts.push(
      tube(
        Array.from({ length: 14 }, (_, i) => {
          const z = lerp(STERN + 0.05, BOW - 0.12, i / 13);
          return [s * (beam(z) - 0.03), edge(z) + 0.03, z] as [number, number, number];
        }),
        0.085,
        0x5a4029,
        56,
      ),
    );
    const rail = [2.6, 3.4, 4.2, 4.9, 5.5].map((z) => [s * (beam(z) - 0.1), edge(z), z] as [number, number, number]);
    rail.forEach(([x, y, z]) => parts.push(rod([x, y, z], [x, y + 0.62, z], 0.022, RAIL)));
    parts.push(
      tube(
        [...rail, [0, edge(6), 6.02] as [number, number, number]].map(
          ([x, y, z]) => [x, y + 0.62, z] as [number, number, number],
        ),
        0.026,
        RAIL,
      ),
    );
    // Old tyres over the side, on short ropes
    for (const z of [-3.6, -1.2, 1.2, 3.2]) {
      const x = s * (beam(z) + 0.1);
      parts.push(
        tint(new TorusGeometry(0.33, 0.13, 8, 18).rotateY(Math.PI / 2).translate(x, 0.86, z), 0x14161a),
        rod([x, 1.1, z], [s * (beam(z) - 0.05), edge(z), z], 0.018, 0x9c8b6c),
      );
    }
    // Bollards and an anchor
    for (const z of [-4.9, 4.3])
      parts.push(
        tint(new CylinderGeometry(0.09, 0.11, 0.42, 10).translate(s * (beam(z) - 0.42), edge(z) - 0.05, z), DARK),
      );
    parts.push(
      rod([s * 0.98, 1.95, 5.05], [s * 1.12, 1.25, 4.86], 0.05, DARK),
      tint(
        new TorusGeometry(0.22, 0.05, 6, 12, Math.PI)
          .rotateZ(Math.PI)
          .rotateY(s * 1.1)
          .translate(s * 1.12, 1.3, 4.86),
        DARK,
      ),
    );
  }
  await breathe();
  // Wheelhouse: base, slanted front, roof with a visor, door
  parts.push(
    block(2.7, 0.75, 2.7, 0, 1.36, -3.35, 0x2f3b4d),
    block(2.5, 1.62, 2.4, 0, 2.5, -3.4, CREAM, 0.09),
    block(2.95, 0.13, 3.0, 0, 3.4, -3.25, DARK, 0.05),
    block(2.2, 0.1, 2.1, 0, 3.5, -3.4, COAT.plaster),
  );
  parts.push(
    block(0.72, 1.5, 0.06, 0.55, 2.4, -4.62, 0x6a4a2c),
    tint(new SphereGeometry(0.045, 8, 6).translate(0.3, 2.4, -4.67), 0xd8b35a),
  );
  // Window frames
  for (const x of [-0.76, 0, 0.76]) parts.push(block(0.74, 0.8, 0.07, x, 2.66, -2.2, STEEL, 0.03));
  for (const s of [1, -1])
    for (const z of [-2.9, -3.8]) parts.push(block(0.07, 0.74, 0.72, s * 1.25, 2.66, z, STEEL, 0.03));
  await breathe();
  // On the roof: funnel, radar, search light, aerials
  parts.push(
    tint(new CylinderGeometry(0.3, 0.36, 1.35, 18).translate(0.62, 4.1, -4.15), BUFF),
    tint(new CylinderGeometry(0.315, 0.315, 0.3, 18).translate(0.62, 4.62, -4.15), DARK),
    tint(new TorusGeometry(0.3, 0.035, 6, 18).rotateX(Math.PI / 2).translate(0.62, 4.79, -4.15), DARK),
  );
  parts.push(
    rod([-0.55, 3.5, -3.7], [-0.55, 4.5, -3.7], 0.045, STEEL),
    block(1.15, 0.14, 0.2, -0.55, 4.55, -3.7, CREAM, 0.04),
    rod([-0.95, 3.5, -4.3], [-1.0, 5.6, -4.4], 0.014, RAIL),
    tint(new CylinderGeometry(0.16, 0.2, 0.26, 14).rotateX(Math.PI / 2).translate(0.1, 3.72, -2.1), STEEL),
  );
  // Mast with a cargo crane, and the lines that hold it
  const foot: [number, number, number] = [0, 1.05, -1.55],
    head: [number, number, number] = [0, 6.3, -1.75],
    tip: [number, number, number] = [0.35, 5.0, 2.5];
  parts.push(
    rod(foot, head, 0.085, MAST),
    rod([0, 1.7, -1.55], tip, 0.055, MAST),
    rod([-0.7, 5.35, -1.72], [0.7, 5.35, -1.72], 0.035, MAST),
    rod(head, tip, 0.014, DARK),
    rod(tip, [tip[0], 4.2, tip[2]], 0.012, DARK),
    tint(new TorusGeometry(0.1, 0.028, 6, 10).translate(tip[0], 4.1, tip[2]), DARK),
  );
  for (const s of [1, -1])
    parts.push(rod(head, [s * 1.8, 1.7, -0.6], 0.013, DARK), rod(head, [s * 1.85, 1.7, -2.6], 0.013, DARK));
  parts.push(rod(head, [0, 3.25, 5.85], 0.013, DARK));
  await breathe();
  // Winch, rope coils, life rings and a hatch
  parts.push(
    tint(new CylinderGeometry(0.24, 0.24, 0.8, 14).rotateZ(Math.PI / 2).translate(0, 1.95, 4.6), STEEL),
    block(1.0, 0.3, 0.6, 0, 1.68, 4.6, DARK),
  );
  for (const [x, z] of [
    [1.15, -1.5],
    [-1.2, -5.0],
  ] as const)
    for (let k = 0; k < 3; k++)
      parts.push(
        tint(
          new TorusGeometry(0.3 - k * 0.02, 0.055, 6, 18).rotateX(Math.PI / 2).translate(x, 1.1 + k * 0.09, z),
          0xb79c6c,
        ),
      );
  for (const s of [1, -1])
    parts.push(
      tint(new TorusGeometry(0.27, 0.075, 8, 20).rotateY(Math.PI / 2).translate(s * 1.33, 1.95, -3.35), (_x, y, z) =>
        Math.sin(Math.atan2(y - 1.95, z + 3.35) * 4) > 0.3 ? 0xf0ebe0 : 0xd2562f,
      ),
    );
  parts.push(block(2.3, 0.2, 4.4, 0, 1.08, 2.05, STEEL, 0.05));
  return mergeGeometries(parts);
}

/** Paint that has been at sea: seams, streaks of rust, and a dark wet line. Worked out on the ship itself, so it moves with it. */
export const WORN = /* glsl */ `
  float fine=fbm3(Q*5.5), broad=fbm3(Q*vec3(1.1,.6,1.1)+4.);
  float run=vn(vec2(Q.z*4.6+Q.x*1.3, Q.y*.55)), spot=smoothstep(.60,.84,broad*.55+run*.55);
  diffuseColor.rgb*=.80+.18*fine+.22*broad;
  diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.23,.095,.038)*(.6+.8*fine), spot*smoothstep(2.4,.3,Q.y)*.72);
  float seam=1.-smoothstep(.0,.035,abs(fract(Q.z*.62)-.5)), plate=1.-smoothstep(.0,.03,abs(fract(Q.y*1.05+.2)-.5));
  float skin=step(Q.y,1.7); diffuseColor.rgb*=1.-.28*max(seam,plate)*skin;
  diffuseColor.rgb*=mix(.42,1.,smoothstep(-.05,.42,Q.y+(fine-.5)*.3));
  bumpH=broad*.02+fine*.006-max(seam,plate)*.014*skin-spot*.008;`;
export const PLANKS = /* glsl */ `
  float grain=fbm2(vec2(Q.x*26.,Q.z*1.7)), gap=1.-smoothstep(.0,.07,abs(fract(Q.x*3.1)-.5)), butt=1.-smoothstep(.0,.02,abs(fract(Q.z*.31+floor(Q.x*3.1+.5)*.37)-.5));
  diffuseColor.rgb*=.62+.62*grain; diffuseColor.rgb*=1.-.62*max(gap,butt);
  diffuseColor.rgb=mix(diffuseColor.rgb, diffuseColor.rgb*.5, smoothstep(.52,.75,fbm2(Q.xz*.8+3.)));
  bumpH=grain*.02-max(gap,butt)*.03;`;

const PAINTS: Filled<number> = [0x24405e, 0x2f5a49, 0x7b2f29, 0x3a3f4a, 0x2a5f73, 0x5b4636, 0x44527e, 0x6d6a3c];

export async function shipyard(u: Shared, glow: Texture, breathe: Breathe) {
  const worn = surface(u, "worn", { vertexColors: true, roughness: 0.62, metalness: 0.08 }, WORN);
  const planks = surface(u, "planks", { vertexColors: true, roughness: 0.78 }, PLANKS);
  // The deck and the inner side of the hull are seen from above
  const lining = surface(u, "lining", { vertexColors: true, roughness: 0.7, side: DoubleSide }, WORN);
  const gear = await fittings(breathe),
    deck = inside(),
    cover = lid(),
    unseen = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide });
  const front = [-0.76, 0, 0.76].map((x) => new BoxGeometry(0.6, 0.64, 0.05).translate(x, 2.66, -2.17));
  const sides = [1, -1].flatMap((s) =>
    [-2.9, -3.8].map((z) => new BoxGeometry(0.05, 0.58, 0.58).translate(s * 1.27, 2.66, z)),
  );
  const panes = mergeGeometries([...front, ...sides]);
  const lit = new MeshBasicMaterial({ color: new Color(1.9, 1.02, 0.42) });
  const dot = new SphereGeometry(0.075, 10, 8);
  const lamps: [number, number, number, Color][] = [
    [-1.42, 3.2, -2.3, new Color(0.3, 2.6, 0.9)],
    [1.42, 3.2, -2.3, new Color(3, 0.35, 0.25)],
    [0, 6.36, -1.75, new Color(3.4, 3, 2.4)],
  ];
  const lampPaint = lamps.map((l) => new MeshBasicMaterial({ color: l[3] }));

  /** White water where the hull cuts the sea, and the dark shape the ship leaves on it */
  const skirt = new PlaneGeometry(9, 26).rotateX(-Math.PI / 2).translate(0, 0, -4);

  return (index: number) => {
    const group = new Group(),
      rock = new Group();
    const body = new Mesh(hull(itemAt(PAINTS, index % PAINTS.length)), lining);
    const metal = new Mesh(gear, worn),
      floor = new Mesh(deck, planks);
    for (const m of [body, metal, floor]) m.castShadow = m.receiveShadow = true;
    const top = new Mesh(cover, unseen);
    top.renderOrder = 0.5;
    rock.add(body, metal, floor, new Mesh(panes, lit), top);
    lamps.forEach(([x, y, z], i) => {
      const lamp = new Mesh(dot, lampPaint[i]);
      lamp.position.set(x, y, z);
      rock.add(lamp);
    });
    const cabin = halo(glow, 4.2, 0.42),
      mast = halo(glow, 2.6, 0.5);
    cabin.position.set(0, 2.7, -1.9);
    mast.position.set(0, 6.36, -1.75);
    rock.add(cabin, mast);
    const speed = { value: 0 };
    const foam = new Mesh(
      skirt,
      new ShaderMaterial({
        uniforms: Object.assign({ uSpeed: speed, uSeed: { value: index * 7.3 } }, u),
        transparent: true,
        depthWrite: false,
        vertexShader:
          "varying vec3 vP; varying vec2 vL; void main(){ vL=position.xz; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
        fragmentShader: /* glsl */ `${COMMON} varying vec3 vP; varying vec2 vL; uniform float uSpeed, uSeed;
        void main(){
          float z=vL.y, t=clamp(z/5.4,0.,1.), s=clamp(-z/5.6,0.,1.);
          float b=1.78*sqrt(max(0.,1.-pow(t,2.6)))*(1.-.16*pow(s,2.4));
          float past=max(z-5.1,0.)+max(-5.7-z,0.), off=length(vec2(max(abs(vL.x)-b,0.),past));
          float n=fbm2(vP.xz*1.5+vec2(uTime*.25+uSeed,-uTime*.2)), n2=fbm2(vP.xz*4.2-uTime*.3);
          float rim=smoothstep(.55+uSpeed*.5,.0,off+n*.7-.28)*(.38+.6*uSpeed);
          // The wake opens out behind a moving ship
          float back=max(-4.6-z,0.), arm=abs(abs(vL.x)-(1.2+back*.2));
          float wake=uSpeed*smoothstep(12.,1.,back)*step(.01,back)*(smoothstep(.9,.0,arm+n*.7-.2)+.5*smoothstep(1.8,.2,abs(vL.x)+n*.8));
          float white=clamp((rim+wake)*smoothstep(.22,.62,n2+.18),0.,1.);
          float shade=smoothstep(2.6,.1,off)*.62;
          vec3 c=mix(vec3(.004,.010,.018), vec3(.30,.37,.44)+uWarm*beamOn(vP)*.35, white);
          gl_FragColor=vec4(haze(c,vP), max(white*.9,shade));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      }),
    );
    foam.position.y = 0.06;
    foam.renderOrder = 1;
    group.add(rock, foam);
    return {
      group,
      rock,
      setSpeed: (v: number) => {
        speed.value = smoothstep(v, 0.4, 7);
      },
    };
  };
}

export type Shipyard = Awaited<ReturnType<typeof shipyard>>;

/** Wooden crates. The picture is lit by the scene, but keeps enough light of its own to be read at night. */
export const crateShape = () => new RoundedBoxGeometry(1.5, 1.5, 1.5, 2, 0.06);
