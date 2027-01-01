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
import { smooth } from "@/lib/smooth";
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
        vA=uStars*air*starlight()*(1.-smoothstep(0.,.5,uStorm))*clamp(.30+1.9*pow(bright,.62),0.,3.)*(.86+.14*sin(uTime*(1.3+fract(aStar.x*91.)*2.)+aStar.y*40.));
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

/** Half the width of the belt that is drawn, in radians. The band itself is narrower and fades out inside it. */
const BELT = 0.3;
/** The Milky Way: a long band with a dark lane along its middle. Only the points under the belt are worked out. */
function buildMilkyWay(u: Shared, much: { value: number }) {
  const pole = onSky(12.857, 27.13),
    middle = onSky(17.761, -28.94),
    side = new Vector3().crossVectors(pole, middle),
    at: number[] = [],
    where: number[] = [],
    index: number[] = [];
  const around = 120,
    rows = 6,
    v = new Vector3();
  for (let i = 0; i <= around; i++)
    for (let k = 0; k <= rows; k++) {
      const l = (i / around) * Math.PI * 2,
        b = (k / rows - 0.5) * 2 * BELT;
      v.set(0, 0, 0)
        .addScaledVector(middle, Math.cos(l) * Math.cos(b))
        .addScaledVector(side, Math.sin(l) * Math.cos(b))
        .addScaledVector(pole, Math.sin(b));
      at.push(v.x, v.y, v.z);
      where.push(l, b);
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
      uniforms: Object.assign({ uMuch: much }, u),
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `${COMMON}${BEHIND} uniform mat3 uTurn; uniform float uStars; uniform float uMuch; attribute vec2 aAt; varying vec2 vB; varying float vA;
      void main(){ vec3 d=uTurn*position; vB=aAt;
        vA=d.y<-.05?0.:uStars*starlight()*(1.-smoothstep(0.,.5,uStorm))*uMuch*smoothstep(.0,mix(.60,.30,uMuch),d.y)*clear(vec3(d.x,max(d.y,.0),d.z));
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+d*1300.,1.); }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec2 vB; varying float vA;
      void main(){ if(vA<.004) discard;
        // Along the band everything is long, across it short
        float l=vB.x, b=vB.y+.030*sin(l*2.3+1.)+.012*sin(l*7.1);
        // Its edges are ragged: clouds of stars push out here and fall back there
        b+=.08*(fbm2(vec2(l*6.5,vB.y*9.)+21.)-.47);
        float n=fbm2(vec2(l*9.,b*26.)+4.);
        float heart=pow(.5+.5*cos(l),2.), wide=mix(.060,.095,heart);
        float band=exp(-pow(b/wide,2.))*(.55+.75*heart)*(.45+1.1*n)+exp(-pow(b/.17,2.))*.16;
        // Dust in front of it: one dark lane that winds, splits and ends
        float way=b-.014+.045*(vn(vec2(l*4.3,vB.y*6.+2.))-.5)+.030*(vn(vec2(l*13.,vB.y*17.+7.))-.5);
        float lane=exp(-pow(way/(.006+.012*vn(vec2(l*5.,3.))),2.))*smoothstep(.34,.66,vn(vec2(l*4.6,9.))+.22*heart);
        band*=1.-.74*lane;
        // Stars too faint to stand alone: grain, not fog
        vec2 cell=vec2(l*300.,vB.y*300.), id=floor(cell); float r=h21(id+.7);
        vec2 jit=vec2(h21(id+3.3),h21(id+8.1))*.7+.15;
        float grain=pow(r,7.)*smoothstep(.24,.0,length(fract(cell)-jit))*(band*2.6+.03)*(1.-.7*lane);
        gl_FragColor=vec4(vec3(.66,.76,.95)*(band*.072+grain*.36)*vA,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
}

export function buildRealSky(u: Shared): Extra {
  const group = new Group(),
    much = { value: 1 },
    milk = buildMilkyWay(u, much),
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
    // In the evening it stands upright behind the tower, as it truly does at that hour, and would look like a beam or a curtain.
    // So it is only hinted at, and comes out as the night goes on
    move({ place, progress }) {
      much.value = place > 0 ? MathUtils.lerp(0.45, 1, smooth(0.2, 0.9, place)) : MathUtils.lerp(0.14, 0.45, progress);
    },
    show(now) {
      group.visible = now > 0;
      u.uStars.value = now;
    },
  };
}
