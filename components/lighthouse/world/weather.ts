import {
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MathUtils,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from "three";
import { COMMON } from "./glsl";
import type { Shared } from "./glsl";
import { random } from "./noise";

/** The height of the long waves at one spot. The same sum as swell() in glsl.ts. */
export const swell = (u: Shared, x: number, z: number) => {
  const t = u.uTime.value;
  return (
    u.uStorm.value *
    (1.5 * Math.sin(x * 0.085 + z * 0.04 + t * 1.05) +
      0.95 * Math.sin(z * 0.15 - x * 0.06 + t * 1.35) +
      0.45 * Math.sin(x * 0.27 + z * 0.21 + t * 1.9))
  );
};

const DROPS = 1100,
  ROOM = 46;
/** Rain around the viewer, driven by the wind. Every drop is a thin streak that faces the camera, and the shader lets it fall. */
export function buildRain(u: Shared) {
  const next = random(31),
    quad = new PlaneGeometry(1, 1),
    g = new InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute("position", quad.getAttribute("position"));
  g.setAttribute(
    "aAt",
    new InstancedBufferAttribute(new Float32Array(Array.from({ length: DROPS * 3 }, () => next() * ROOM)), 3),
  );
  const rain = new Mesh(
    g,
    new ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      vertexShader: /* glsl */ `${COMMON} attribute vec3 aAt; varying float vA; varying vec2 vQ; void main(){ vQ=position.xy;
      vec3 way=normalize(vec3(.34,-1.,.14)), p=mod(aAt+way*uTime*34.-cameraPosition,${ROOM}.)-${ROOM / 2}.; float far=length(p); p+=cameraPosition;
      vec3 across=normalize(cross(way,p-cameraPosition));
      // Never thinner than about a pixel, or it would flicker instead of fall
      p+=across*position.x*(.012+far*.0016)+way*position.y*1.5;
      vA=uStorm*smoothstep(2.5,7.,far)*smoothstep(${ROOM / 2}.,13.,far);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: /* glsl */ `${COMMON} varying float vA; varying vec2 vQ; void main(){ gl_FragColor=vec4(vec3(.58,.68,.80)*(1.+uFlash*.8),vA*(1.-uDawn)*.30*(.5-vQ.y)*smoothstep(.5,.2,abs(vQ.x))); }`,
    }),
  );
  rain.frustumCulled = false;
  rain.renderOrder = 7;
  return rain;
}

/** Seconds between two flashes, and the least there can ever be. Three a second can make people ill; this is far from it. */
const OFTEN = 9,
  LEAST = 3;
/**
 * Lightning far away: one soft swell of light, never a flicker. It comes by itself in bad weather, and once when the
 * visitor's own system breaks. Returns how bright it is at a moment, 0 to 1.
 */
export function buildLightning() {
  let last = -OFTEN,
    due = 0,
    worse = false;
  return (seconds: number, storm: number, broken: boolean) => {
    if (broken && !worse) due = Math.max(seconds + 0.35, last + LEAST);
    worse = broken;
    if (storm > 0.55 && seconds >= due) {
      last = seconds;
      due = seconds + OFTEN;
    }
    const t = seconds - last;
    return MathUtils.smoothstep(t, 0, 0.12) * (1 - MathUtils.smoothstep(t, 0.2, 1.3));
  };
}
