import {
  AdditiveBlending,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  BufferGeometry,
  Group,
  MathUtils,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import { COMMON } from "@/components/lighthouse/world/glsl";
import type { Shared } from "@/components/lighthouse/world/glsl";
import { STARS } from "./catalogue";
import type { Extra } from "./index";

const onSky = (hours: number, north: number) => {
  const a = MathUtils.degToRad(hours * 15),
    d = MathUtils.degToRad(north);
  return new Vector3(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d));
};
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const number = (at: number, long: number) =>
  [...STARS.slice(at, at + long)].reduce((n, letter) => n * 64 + LETTERS.indexOf(letter), 0);

/** Clouds hide what is behind them. The same clouds as skyFull() in scenery.ts. */
const BEHIND = /* glsl */ `float clear(vec3 d){ vec2 q=d.xz/(d.y+.12); float n=fbm2(q*.9+vec2(uTime*.004,0.)+fbm2(q*.5)*1.4);
  return 1.-.9*smoothstep(.44-.26*uStorm,.80-.24*uStorm,n)*smoothstep(0.,.14,d.y); }`;

function buildStars(u: Shared) {
  const count = STARS.length / 5,
    at = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const v = onSky((number(i * 5, 2) / 4095) * 24, (number(i * 5 + 2, 2) / 4095) * 180 - 90);
    at.set([v.x, v.y, v.z, number(i * 5 + 4, 1) / 11 - 1.5], i * 4);
  }
  const quad = new PlaneGeometry(1, 1),
    g = new InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute("position", quad.getAttribute("position"));
  g.setAttribute("aStar", new InstancedBufferAttribute(at, 4));
  return new Mesh(
    g,
    new ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `${COMMON}${BEHIND} attribute vec4 aStar; uniform mat3 uTurn; uniform float uStars; varying vec2 vQ; varying float vA;
      void main(){ vec3 d=uTurn*aStar.xyz; vQ=position.xy*2.;
        float bright=pow(2.512,-aStar.w);
        // Near the sea the air takes light away, more from the faint ones
        float air=smoothstep(.015,.30,d.y);
        vA=uStars*air*(1.-uDawn)*(1.-smoothstep(0.,.5,uStorm))*clamp(.30+1.9*pow(bright,.62),0.,3.)*(.86+.14*sin(uTime*(1.3+fract(aStar.x*91.)*2.)+aStar.y*40.));
        if(d.y<.01||vA<.01){ gl_Position=vec4(2.,2.,2.,1.); return; }
        vA*=clear(d);
        vec4 c=viewMatrix*vec4(cameraPosition+d*1250.,1.);
        c.xy+=position.xy*(6.+20.*clamp(pow(bright,.55),0.,1.25));
        gl_Position=projectionMatrix*c; }`,
      fragmentShader: /* glsl */ `varying vec2 vQ; varying float vA;
      void main(){ float r=length(vQ); float a=exp(-r*r*34.)*2.2+exp(-r*6.)*.22*smoothstep(1.,.5,r);
        gl_FragColor=vec4(vec3(.80,.90,1.)*a*vA,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
}

/** The Milky Way as a belt around the sky, so only the points it covers are worked out */
function buildMilkyWay(u: Shared) {
  const pole = onSky(12.857, 27.13),
    middle = onSky(17.761, -28.94),
    side = new Vector3().crossVectors(pole, middle),
    at: number[] = [],
    where: number[] = [],
    index: number[] = [];
  const around = 72,
    rows = 4,
    wide = 0.42,
    v = new Vector3();
  for (let i = 0; i <= around; i++)
    for (let k = 0; k <= rows; k++) {
      const l = (i / around) * Math.PI * 2,
        b = (k / rows - 0.5) * 2 * wide;
      v.set(0, 0, 0)
        .addScaledVector(middle, Math.cos(l) * Math.cos(b))
        .addScaledVector(side, Math.sin(l) * Math.cos(b))
        .addScaledVector(pole, Math.sin(b));
      at.push(v.x, v.y, v.z);
      where.push(l, b / wide);
      if (i < around && k < rows) {
        const a = i * (rows + 1) + k,
          c = a + rows + 1;
        index.push(a, c, a + 1, a + 1, c, c + 1);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(at, 3));
  g.setAttribute("aAt", new Float32BufferAttribute(where, 2));
  g.setIndex(index);
  return new Mesh(
    g,
    new ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `uniform mat3 uTurn; attribute vec2 aAt; varying vec2 vB; varying vec3 vD;
      void main(){ vD=uTurn*position; vB=aAt; gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+vD*1300.,1.); }`,
      fragmentShader: /* glsl */ `${COMMON} uniform float uStars; varying vec2 vB; varying vec3 vD;
      void main(){ vec3 d=normalize(vD); if(d.y<.01) discard;
        vec2 q=vec2(vB.x*3.2,vB.y*1.3);
        float n=fbm2(q*3.4+4.), lane=fbm2(vec2(q.x*2.6,q.y*5.)+fbm2(q*1.6)*1.5+11.);
        vec2 grain=vec2(vB.x*210.,vB.y*88.), cell=floor(grain), jit=vec2(h21(cell+3.3),h21(cell+8.1))*.7+.15; float fine=pow(h21(cell),9.)*smoothstep(.20,.0,length(fract(grain)-jit));
        float core=exp(-vB.y*vB.y*7.)*(.55+.9*pow(.5+.5*cos(vB.x),3.));
        float dust=smoothstep(.36,.56,lane+abs(vB.y+.05)*.75);
        float a=core*(.10+1.5*n*n*1.6+fine*3.2)*mix(.16,1.,dust)*smoothstep(.03,.38,d.y);
        gl_FragColor=vec4(vec3(.62,.74,1.)*a*.120*uStars*(1.-uDawn)*(1.-smoothstep(0.,.5,uStorm)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
}

export function buildRealSky(u: Shared): Extra {
  const group = new Group(),
    milk = buildMilkyWay(u),
    stars = buildStars(u);
  for (const m of [milk, stars]) {
    m.frustumCulled = false;
    // Right after the sky and before the sea, so the island covers them
    m.renderOrder = -9;
    group.add(m);
  }
  return {
    name: "sky",
    group,
    // Straight above the map only water is in the picture. In the storm the clouds are shut.
    here: ({ place, progress }) =>
      (place > 0.3 || progress < 0.92 ? 1 : 0) * (place > 2.9 && place < 3.3 ? 0 : 1) * (place > 3.95 ? 0 : 1),
    show(much) {
      group.visible = much > 0;
      u.uStars.value = much;
    },
  };
}
