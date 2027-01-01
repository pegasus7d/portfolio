import {
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import { COMMON } from "@/components/lighthouse/world/glsl";
import type { Shared } from "@/components/lighthouse/world/glsl";
import { random } from "@/components/lighthouse/world/noise";
import type { Extra } from "./index";

const OUTPUT = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";
/** Where the waves hit the island, in degrees around it, as the viewer in the storm sees it. And how hard. */
const HITS = [
  [176, 1.25],
  [199, 0.75],
  [222, 1.15],
  [247, 0.85],
] as const;
const EACH = 120;

/** A thundercloud far behind the island. The lightning is inside it, so it glows like a lamp behind a curtain. */
function buildCloud(u: Shared, much: { value: number }, free: { value: Vector2 }) {
  const cloud = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      uniforms: Object.assign({ uMuch: much, uFree: free }, u),
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `varying vec2 vQ; void main(){ vQ=position.xy+.5;
        vec3 far=normalize(vec3(.895,0.,.446)), right=vec3(-far.z,0.,far.x);
        vec3 p=vec3(cameraPosition.x,0.,cameraPosition.z)+far*1200.+right*position.x*1000.+vec3(0.,vQ.y*600.-14.,0.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec2 vQ; uniform float uMuch; uniform vec2 uFree, uRes;
      float puff(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*(1.-abs(vn(p)*2.-1.)); p=p*2.1+7.7; a*=.5; } return s; }
      void main(){ vec2 q=vec2((vQ.x-.5)*1.7,vQ.y);
        vec2 move=vec2(uTime*.006,-uTime*.010);
        // Heaps on heaps: the large ones push the small ones about
        float big=vn(q*3.3+move*.6+3.), n=puff(q*2.7+big*.42+move);
        // A wide foot, a tower, and a flat top that the wind pulls out
        float half1=mix(.66,.34,smoothstep(.0,.50,q.y))+.36*smoothstep(.60,.90,q.y)*(q.x>0.?1.2:.6);
        float thick=min(half1-abs(q.x-.04)+(n-.55)*.75+(big-.5)*.30, (.95-q.y+(n-.5)*.16)*1.2);
        // Its foot hangs in strings of rain and is gone before it reaches the sea
        float rain=vn(vec2(q.x*26.+q.y*3.,q.y*2.5-uTime*.5)), foot=smoothstep(.05,.34,vQ.y+(rain-.5)*.14);
        float a=smoothstep(.0,.26,thick)*smoothstep(.0,.14,vQ.x)*smoothstep(1.,.86,vQ.x)*smoothstep(1.,.95,vQ.y)*foot*foot;
        vec2 to=q+vec2(-.045,.075); float up=puff(to*2.5+vn(to*3.3+move*.6+3.)*.42+move);
        float moon=clamp((n-up)*3.+.30,0.,1.)*(.35+.65*smoothstep(.05,.7,q.y));
        vec3 c=mix(vec3(.016,.023,.032),vec3(.078,.098,.128),moon);
        float core=length((q-vec2(.10,.38))*vec2(1.5,1.)), deep=exp(-core*core*7.)+.5*exp(-length((q-vec2(-.14,.24))*vec2(1.,1.6))*6.);
        // The light is in its heart. Towards the edges the cloud is too thick, and below it there is only rain
        c+=vec3(.35,.44,.62)*uFlash*min(deep,1.)*(.30+1.05*n*n)*smoothstep(.02,.40,thick)*smoothstep(.10,.34,vQ.y);
        // It is bright only where no words stand: below and to the right of them
        vec2 at=vec2(gl_FragCoord.x/uRes.x,1.-gl_FragCoord.y/uRes.y);
        c*=mix(.30,1.,smoothstep(uFree.x-.10,uFree.x+.02,at.x)*smoothstep(uFree.y-.05,uFree.y+.07,at.y));
        c=mix(c,skyBase(vec3(.91,.015,.40)),exp(-vQ.y*9.)*.8);
        gl_FragColor=vec4(c,a*.94*(1.-.55*smoothstep(.62,.92,vQ.y))*uMuch*smoothstep(.1,.6,uStorm)*(1.-uDawn)); ${OUTPUT} }`,
    }),
  );
  cloud.frustumCulled = false;
  cloud.renderOrder = -8;
  return cloud;
}

/** Water thrown up where a wave meets the rocks, and at the bow of the boat. Each drop flies as a thrown stone does. */
function buildSpray(u: Shared, shore: Float32Array, much: { value: number }, bow: { value: Vector3 }) {
  const next = random(47),
    count = (HITS.length + 1) * EACH,
    from = new Float32Array(count * 4),
    way = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const hit = HITS[Math.floor(i / EACH)],
      a = (((hit?.[0] ?? 0) + (next() - 0.5) * 15) * Math.PI) / 180;
    const hard = hit?.[1] ?? 0.3,
      r = (shore[Math.floor((a / (Math.PI * 2)) * shore.length) % shore.length] ?? 30) + 1.5,
      side = (next() - 0.5) * 5;
    from.set(hit ? [Math.cos(a) * r, 0.2, Math.sin(a) * r, 1] : [0, 1, 0, 0], i * 4);
    // Out from the rock and mostly up. The wind takes it back over the land.
    const out = 1 + next() * 3;
    way.set(
      [
        Math.cos(a) * out - Math.sin(a) * side,
        (8 + next() ** 1.4 * 13) * Math.sqrt(hard),
        Math.sin(a) * out + Math.cos(a) * side,
        next(),
      ],
      i * 4,
    );
  }
  const quad = new PlaneGeometry(1, 1),
    g = new InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute("position", quad.getAttribute("position"));
  g.setAttribute("aFrom", new InstancedBufferAttribute(from, 4));
  g.setAttribute("aWay", new InstancedBufferAttribute(way, 4));
  const spray = new Mesh(
    g,
    new ShaderMaterial({
      uniforms: Object.assign({ uMuch: much, uBow: bow }, u),
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `${COMMON} attribute vec4 aFrom, aWay; uniform vec3 uBow; uniform float uMuch; varying vec2 vQ; varying float vA; varying vec3 vP; varying float vS;
      void main(){ vQ=position.xy; vS=aWay.w*40.;
        vec3 at=aFrom.w>.5?aFrom.xyz:uBow;
        // The crest of the longest wave, the first line of swell(), sets it off
        float turns=(at.x*.085+at.z*.040+uTime*1.05-1.571)/6.2832; float wave=floor(turns), t=fract(turns)*5.984-aWay.w*.55;
        float luck=.55+.45*h21(vec2(wave,at.x));
        vec3 v=aWay.xyz*luck*mix(.95,1.,aFrom.w);
        float drag=(1.-exp(-t*.55))/.55;
        vP=at+v*drag+vec3(5.,0.,2.)*t*t*.22-vec3(0.,4.9*t*t*.82,0.);
        float life=smoothstep(0.,.12,t)*smoothstep(3.4,1.,t);
        vA=life*uStorm*uMuch*step(-.5,vP.y);
        float wide=mix(.6,1.,aFrom.w)*(.55+t*1.75)*(.6+aWay.w*.8);
        vec4 c=viewMatrix*vec4(vP,1.); float fly=v.y*exp(-t*.55)-8.*t; c.xy+=position.xy*vec2(wide,wide*(1.+min(abs(fly)*.13,1.4))); gl_Position=vA>.004?projectionMatrix*c:vec4(2.,2.,2.,1.); }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec2 vQ; varying float vA, vS; varying vec3 vP;
      void main(){ float e=smoothstep(.5,.05,length(vQ)); float n=vn(vQ*7.+vS)*.6+vn(vQ*17.-vS)*.5;
        vec3 c=vec3(.27,.32,.385)*(1.+uFlash*1.6)+uWarm*beamOn(vP)*.34;
        gl_FragColor=vec4(haze(c,vP),e*smoothstep(.20,.70,n)*vA*.66); ${OUTPUT} }`,
    }),
  );
  spray.frustumCulled = false;
  spray.renderOrder = 3;
  return spray;
}

export function buildStorm(u: Shared, shore: Float32Array): Extra {
  const much = { value: 0 },
    bow = { value: new Vector3() },
    free = { value: new Vector2() },
    group = new Group();
  group.add(buildCloud(u, much, free), buildSpray(u, shore, much, bow));
  return {
    name: "storm",
    group,
    here: ({ place, storm }) => (place > 2.4 && place < 3.8 && storm > 0.02 ? 1 : 0),
    move: ({ boat, free: room }) => {
      if (room) free.value.set(room.x - room.wide / 2, room.y - room.high / 2);
      boat?.localToWorld(bow.value.set(0, 1, 6));
    },
    show(now) {
      group.visible = now > 0;
      much.value = now;
    },
  };
}
