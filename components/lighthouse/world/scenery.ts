import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  ConeGeometry,
  DataTexture,
  Float32BufferAttribute,
  FloatType,
  Group,
  Mesh,
  NearestFilter,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  CanvasTexture,
  Vector3,
} from "three";
import type { Quaternion } from "three";
import { penFor } from "@/lib/pen";
import { COMMON } from "./glsl";
import type { Shared } from "./glsl";

const OUTPUT = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";

const CLOUDS = /* glsl */ `
vec3 skyFull(vec3 d){
  vec3 c = skyBase(d);
  if(d.y>0.){
    vec2 q = d.xz/(d.y+.12);
    float n = fbm2(q*.9+vec2(uTime*.004,0.)+fbm2(q*.5)*1.4);
    float cl = smoothstep(.44-.26*uStorm,.80-.24*uStorm,n)*smoothstep(.0,.14,d.y);
    float lit = smoothstep(.75,.35,fbm2(q*.9+uSun.xz*.22+fbm2(q*.5)*1.4));
    vec3 cc = mix(mix(vec3(.008,.014,.026),vec3(.040,.058,.086),lit), mix(vec3(.115,.085,.150),mix(vec3(.60,.27,.37),vec3(.92,.36,.19),smoothstep(.80,.98,dot(d,uSun))),lit), uDawn);
    c = mix(c,cc,cl*.72);
  }
  return c;
}`;

export function buildSky(u: Shared) {
  const sky = new Mesh(
    new SphereGeometry(1400, 48, 32),
    new ShaderMaterial({
      uniforms: u,
      side: BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: /* glsl */ `${COMMON}${CLOUDS} varying vec3 vD; uniform mat3 uTurn; uniform float uStars;
      void main(){
        vec3 d=normalize(vD); vec3 c=skyFull(d);
        vec3 o3=d*uTurn, a=abs(o3); vec2 q=(a.y>max(a.x,a.z)?o3.xz/a.y:a.x>a.z?vec2(o3.z/a.x,o3.y/a.x):vec2(o3.x/a.z,o3.y/a.z))*95.;
        vec2 id=floor(q); float r=h21(id+.5); vec2 o=vec2(h21(id+3.1),h21(id+7.7))*.6+.2;
        float star=smoothstep(.10*fract(r*57.)+.035,0.,length(fract(q)-o))*step(.93,r);
        star*=(.6+.4*sin(uTime*(.6+r*2.)+r*40.))*(.3+1.6*fract(r*91.))*(1.-.50*uStars);
        c+=vec3(.80,.90,1.)*star*starlight()*smoothstep(.02,.32,d.y)*smoothstep(.075,.02,c.g)*(1.-uStorm);
        // A shooting star every few seconds, somewhere new each time
        float shot=floor(uTime/5.5), t=fract(uTime/5.5)*5.5; vec2 rnd=vec2(h21(vec2(shot,3.1)),h21(vec2(shot,8.7)));
        vec2 sky2=vec2(atan(d.x,-d.z),d.y), head=vec2(rnd.x*2.4-1.2,.34+rnd.y*.3)+vec2(.55,-.26)*t*.9, away=normalize(vec2(.55,-.26));
        vec2 rel=sky2-head; float along=-dot(rel,away), side=abs(dot(rel,vec2(-away.y,away.x)));
        c+=vec3(.85,.92,1.)*smoothstep(.0035,0.,side)*smoothstep(.22,0.,along)*step(0.,along)*smoothstep(0.,.12,t)*smoothstep(.75,.35,t)*starlight()*(1.-uStorm)*1.8;
        float disc=dot(d,uSun);
        c+=mix(vec3(.85,.92,1.)*smoothstep(.99972,.99980,disc)*1.6, vec3(6.,3.1,1.15)*smoothstep(.99981,.99989,disc)+vec3(1.1,.50,.17)*pow(max(disc,0.),900.), uDawn)*(1.-uStorm);
        gl_FragColor=vec4(c,1.); ${OUTPUT} }`,
    }),
  );
  sky.renderOrder = -10;
  return sky;
}

/** The water as rings around the viewer: fine close by, where storm waves have a shape, and coarse at the horizon */
function rings() {
  const around = 120,
    out = 64,
    at: number[] = [0, 0, 0],
    index: number[] = [];
  for (let r = 1; r <= out; r++) {
    const far = r <= 48 ? r * 5 : 240 * 1.13 ** (r - 48);
    for (let s = 0; s < around; s++) {
      const a = (s / around) * Math.PI * 2;
      at.push(Math.sin(a) * far, 0, Math.cos(a) * far);
    }
  }
  const id = (r: number, s: number) => (r ? 1 + (r - 1) * around + (s % around) : 0);
  for (let r = 0; r < out; r++)
    for (let s = 0; s < around; s++) {
      if (r) index.push(id(r, s), id(r + 1, s), id(r, s + 1));
      index.push(id(r, s + 1), id(r + 1, s), id(r + 1, s + 1));
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
}

/** Waves, sky and island reflections, the lamp's path on the water, and foam that follows the real shoreline */
export function buildSea(u: Shared, shore: Float32Array) {
  const line = new DataTexture(shore, shore.length, 1, RedFormat, FloatType);
  line.wrapS = RepeatWrapping;
  line.minFilter = line.magFilter = NearestFilter;
  line.needsUpdate = true;
  const sea = new Mesh(
    rings(),
    new ShaderMaterial({
      uniforms: Object.assign({ uShore: { value: line } }, u),
      vertexShader: /* glsl */ `${COMMON} varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.);
        w.y+=swell(w.xz)*smoothstep(230.,120.,length(position.xz)); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */ `${COMMON}${CLOUDS} varying vec3 vP; uniform sampler2D uShore;
      float edgeAt(vec2 p){ float a=atan(p.y,p.x)/6.2831853*${shore.length}.; float i=floor(a), f=fract(a);
        return mix(texture2D(uShore,vec2((i+.5)/${shore.length}.,.5)).r, texture2D(uShore,vec2((i+1.5)/${shore.length}.,.5)).r, f); }
      float wave(vec2 p){ float t=uTime;
        float s=vn(p*.055+vec2(t*.10,t*.16))*1.5; s+=vn(p*.16+vec2(-t*.22,t*.30))*.62;
        s+=vn(p*vec2(.42,.60)+vec2(t*.45,-t*.35))*.26; s+=vn(p*vec2(1.2,1.7)+vec2(-t*.7,t*.9))*.10; return s; }
      void main(){
        vec3 v=vP-cameraPosition; float dist=length(v); vec3 rd=v/dist; vec2 p=vP.xz;
        float e=.10+dist*.0035; float w0=wave(p), wx=wave(p+vec2(e,0.)), wz=wave(p+vec2(0.,e));
        float calm=1./(1.+dist*.0035);
        float rough=.85+.75*uStorm;
        vec2 lean=uStorm>.01 ? vec2(swell(p)-swell(p+vec2(1.,0.)), swell(p)-swell(p+vec2(0.,1.))) : vec2(0.);
        vec3 n=normalize(vec3((w0-wx)/e*rough*calm+lean.x*calm,1.,(w0-wz)/e*rough*calm+lean.y*calm));
        vec3 rf=reflect(rd,n); rf.y=abs(rf.y)+.004;
        float fres=.025+.975*pow(1.-max(dot(-rd,n),0.),5.);
        vec3 mir=skyBase(rf);
        // The island and tower standing in the water, as two rough cylinders
        vec2 q=p, dir=normalize(rf.xz); float b=dot(q,dir), cc=dot(q,q);
        float h1=b*b-cc+27.*27.; if(h1>0.){ float t=-b-sqrt(h1); if(t>0.){ float y=t*rf.y/length(rf.xz); mir=mix(mir,mix(vec3(.016,.020,.028),vec3(.13,.09,.085),uDawn),smoothstep(15.,9.,y)*smoothstep(0.,260.,h1)*.92); } }
        float h2=b*b-cc+2.6*2.6; if(h2>0.){ float t=-b-sqrt(h2); if(t>0.){ float y=t*rf.y/length(rf.xz); mir=mix(mir,mix(vec3(.05,.055,.065),vec3(.35,.24,.2),uDawn),smoothstep(35.,32.,y)*.8); } }
        vec3 deep=mix(vec3(.004,.016,.026),vec3(.035,.060,.085),uDawn);
        float off=length(p)-edgeAt(p);
        float shallow=smoothstep(13.,0.,off);
        vec3 body=mix(deep, mix(vec3(.012,.052,.060),vec3(.10,.17,.17),uDawn), shallow*.8);
        vec3 c=mix(body,mir,clamp(fres,0.,1.));
        // Moon or sun glitter
        float g=max(dot(rf,uSun),0.);
        // From high up the whole road of the moon lies in the picture at once, and would be a white hole in the night
        float high=smoothstep(40.,160.,cameraPosition.y); c+=mix(vec3(.55,.70,.90)*pow(g,240.)*mix(1.6,.05,high), vec3(3.,1.45,.55)*(pow(g,120.)*1.5+pow(g,16.)*.10), uDawn);
        // The lamp seen in the water, and the pool of light under each beam
        vec3 L=normalize(uLamp-vP); c+=uWarm*pow(max(dot(rf,L),0.),260.)*2.4*uPool*mix(1.,.12,uDawn);
        c+=uWarm*beamOn(vP)*uPool*(.020+.10*w0*w0*.25+.30*pow(max(dot(rf,L),0.),7.));
        // Foam: a broken line at the rocks, then lines rolling in
        float br=fbm2(p*.55+vec2(uTime*.10,-uTime*.07)), fi=fbm2(p*2.1-uTime*.12);
        float roll=sin(off*1.15+uTime*.85+br*7.)*.5+.5;
        float foam=smoothstep(2.6,-.6,off+br*3.2-1.6)+smoothstep(.80,1.,roll)*smoothstep(8.5,1.,off)*smoothstep(.36,.62,br)*.75;
        foam*=smoothstep(.26,.60,fi+br*.32);
        vec3 fc=mix(vec3(.15,.19,.24),vec3(.95,.70,.58),uDawn)+uWarm*beamOn(vP)*.30;
        c=mix(c,fc,clamp(foam,0.,1.)*.85);
        // Wind tears the tops off the waves
        if(uStorm>.01){ float crest=smoothstep(.9,2.6,swell(p)/max(uStorm,.2)+w0*.5)*smoothstep(.48,.74,fbm2(p*vec2(1.3,2.2)+uTime*vec2(.35,.2)));
          c=mix(c,vec3(.17,.21,.25)+uWarm*beamOn(vP)*.2,crest*uStorm*.55*calm); }
        gl_FragColor=vec4(haze(c,vP),1.); ${OUTPUT} }`,
    }),
  );
  sea.frustumCulled = false;
  // After everything solid: it covers most of the screen, so what is hidden is never worked out
  sea.renderOrder = 1;
  return sea;
}

const LENGTH = 170;

/** Two shafts of light. The brightness along each line of sight is worked out exactly, so there are no slices or edges. */
export function buildBeams(u: Shared) {
  const group = new Group(),
    beams: { beam: Mesh; way: Vector3 }[] = [];
  const shape = new ConeGeometry(LENGTH * 0.13, LENGTH, 40, 1, false).rotateX(-Math.PI / 2).translate(0, 0, LENGTH / 2);
  for (const which of ["uBeamA", "uBeamB"] as const) {
    const beam = new Mesh(
      shape,
      new ShaderMaterial({
        uniforms: u,
        side: BackSide,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader:
          "varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }",
        fragmentShader: /* glsl */ `${COMMON} varying vec3 vP;
        void main(){
          vec3 b=${which}, rd=normalize(vP-cameraPosition), w=cameraPosition-uLamp;
          float k=dot(rd,b), d=dot(rd,w), e=dot(b,w), den=max(1.-k*k,.0025);
          float t=max((k*e-d)/den,0.), s=max((e-k*d)/den,0.);
          vec3 at=cameraPosition+rd*t; float gap=length(w+rd*t-b*s);
          float width=.38+s*.040;
          float core=exp(-pow(gap/width,2.)*1.9);
          float dust=.62+.75*fbm3(at*.085+vec3(uTime*.16,-uTime*.05,uTime*.09));
          float a=core*dust*smoothstep(.5,3.4,s)*exp(-s/52.)*smoothstep(${LENGTH}.,${LENGTH * 0.55},s)/sqrt(den)*min(1.,t/14.);
          gl_FragColor=vec4(uWarm*a*mix(.115,.030,uDawn),1.); ${OUTPUT} }`,
      }),
    );
    beam.frustumCulled = false;
    beam.renderOrder = 5;
    group.add(beam);
    beams.push({ beam, way: u[which].value });
  }
  return { group, beams };
}

const forward = new Vector3(0, 0, 1);
export const aim = (mesh: { quaternion: Quaternion }, d: Vector3) => mesh.quaternion.setFromUnitVectors(forward, d);

/** Glare around the lamp; it grows when a beam looks at you */
export function buildGlare() {
  const { canvas, pen: g } = penFor(256);
  const fade = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  fade.addColorStop(0, "rgba(255,240,210,1)");
  fade.addColorStop(0.08, "rgba(255,214,150,.55)");
  fade.addColorStop(0.3, "rgba(255,180,95,.13)");
  fade.addColorStop(1, "rgba(255,150,60,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 256, 256);
  const map = new CanvasTexture(canvas);
  const glare = new Sprite(
    new SpriteMaterial({ map, blending: AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }),
  );
  glare.renderOrder = 6;
  return { glare, map };
}
