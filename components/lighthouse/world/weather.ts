import { BufferGeometry, Float32BufferAttribute, LineSegments, MathUtils, ShaderMaterial } from "three";
import { COMMON, type Shared } from "./glsl";
import { random } from "./noise";

/** The height of the long waves at one spot. The same sum as swell() in glsl.ts. */
export const swell = (u: Shared, x: number, z: number) => {
  const t = u.uTime.value;
  return u.uStorm.value * (1.5 * Math.sin(x * 0.085 + z * 0.04 + t * 1.05) + 0.95 * Math.sin(z * 0.15 - x * 0.06 + t * 1.35) + 0.45 * Math.sin(x * 0.27 + z * 0.21 + t * 1.9));
};

const DROPS = 700, ROOM = 44;
/** Rain around the viewer, driven by the wind. Every drop is a short line, and the shader lets it fall. */
export function buildRain(u: Shared) {
  const next = random(31), at: number[] = [];
  for (let i = 0; i < DROPS; i++) { const x = next() * ROOM, y = next() * ROOM, z = next() * ROOM; at.push(x, y, z, x, y, z); }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(at, 3));
  // Which end of its line a point is: 0 the drop itself, 1 the tail behind it
  g.setAttribute("aTail", new Float32BufferAttribute(Array.from({ length: DROPS * 2 }, (_, i) => i % 2), 1));
  const rain = new LineSegments(g, new ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `${COMMON} attribute float aTail; varying float vA; void main(){ vec3 way=normalize(vec3(.30,-1.,.12)), p=position+way*uTime*38.;
      p=mod(p-cameraPosition,${ROOM}.)-${ROOM / 2}.; float far=length(p); p+=cameraPosition-way*aTail*.9;
      vA=uStorm*smoothstep(3.,8.,far)*smoothstep(${ROOM / 2}.,12.,far)*(1.-aTail*.8);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: "varying float vA; void main(){ gl_FragColor=vec4(.62,.72,.82,vA*.55); }",
  }));
  rain.frustumCulled = false;
  rain.renderOrder = 7;
  return rain;
}

/** One soft swell of light far away, about every eleven seconds. Never a flicker: that can make people ill. */
export function lightning(seconds: number, storm: number) {
  const t = (seconds % 11) - 4;
  return t < 0 || t > 1.4 ? 0 : MathUtils.smoothstep(storm, 0.35, 0.8) * MathUtils.smoothstep(t, 0, 0.18) * (1 - MathUtils.smoothstep(t, 0.25, 1.4));
}
