import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
} from "three";
import type { Texture, Vector3 } from "three";
import { COMMON } from "./glsl";
import type { Shared } from "./glsl";
import { random } from "./noise";

const OUTPUT = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";

/** Low banks of sea mist around the cliffs. They glow where a beam passes through. */
export function buildMist(u: Shared, shore: Float32Array) {
  const next = random(23);
  const count = 14;
  const at = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const a = ((i + next() * 0.6) / count) * Math.PI * 2;
    const r = (shore[Math.floor((a / (Math.PI * 2)) * shore.length) % shore.length] ?? 0) + 7 + next() * 12;
    at.set([Math.cos(a) * r, Math.sin(a) * r, 30 + next() * 22, next() * 50], i * 4);
  }
  const quad = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.getAttribute("position"));
  geometry.setAttribute("aAt", new InstancedBufferAttribute(at, 4));
  const mist = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `attribute vec4 aAt; uniform float uTime; varying vec3 vP; varying vec2 vQ; varying float vS;
      void main(){ vQ=position.xy; vS=aAt.w;
        vec3 c=vec3(aAt.x+sin(uTime*.05+aAt.w)*5.,2.1,aAt.y+cos(uTime*.04+aAt.w)*5.);
        vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
        vP=c+right*position.x*aAt.z+vec3(0.,1.,0.)*position.y*aAt.z*.24;
        gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec3 vP; varying vec2 vQ; varying float vS;
      void main(){ float e=smoothstep(.5,.08,length(vQ*vec2(1.,1.05)));
        float n=smoothstep(.30,.78,fbm2(vQ*vec2(4.6,2.2)+vec2(vS+uTime*.035,vS*.7)));
        float near=smoothstep(8.,34.,length(vP-cameraPosition));
        vec3 c=mix(vec3(.050,.085,.130),vec3(.86,.46,.33),uDawn)+uWarm*beamOn(vP)*.16;
        gl_FragColor=vec4(c,e*n*near*mix(.50,.42,uDawn)); ${OUTPUT} }`,
    }),
  );
  mist.frustumCulled = false;
  mist.renderOrder = 4;
  return mist;
}

/**
 * Gulls circling the tower. The wings are two triangles each; the shader does the flying. They rise from the body, come down
 * again and point back: with straight wings and a long body a gull had four points, like the stars that a visitor looks for.
 */
export function buildBirds(u: Shared, centre: Vector3) {
  const next = random(5);
  const count = 11;
  const wing = new BufferGeometry();
  // x is along the wings, z along the body; the tips are what flap
  wing.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array([
        0, 0, 0.26, 0.85, 0.34, 0.3, 0, 0, -0.16, 0.85, 0.34, 0.3, 1.85, 0.02, -0.5, 0.8, 0.3, 0.04, 0, 0, 0.26, 0, 0,
        -0.16, -0.85, 0.34, 0.3, -0.85, 0.34, 0.3, -0.8, 0.3, 0.04, -1.85, 0.02, -0.5, 0, 0.02, 0.4, 0.09, 0, 0, -0.09,
        0, 0, 0.09, 0, 0, 0, 0.02, -0.5, -0.09, 0, 0,
      ]),
      3,
    ),
  );
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", wing.getAttribute("position"));
  const path = new Float32Array(count * 4);
  for (let i = 0; i < count; i++)
    path.set([13 + next() * 26, -6 + next() * 17, next() * 6.28, 0.13 + next() * 0.1], i * 4);
  geometry.setAttribute("aPath", new InstancedBufferAttribute(path, 4));
  const birds = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms: u,
      side: DoubleSide,
      vertexShader: /* glsl */ `attribute vec4 aPath; uniform float uTime; varying vec3 vP;
      void main(){ float a=aPath.z+uTime*aPath.w; float g=sin(uTime*.6+aPath.z*3.)*.5+.5;
        float beat=sin(uTime*7.+aPath.z*9.)*mix(.12,.62,g); vec3 p=position; float s=abs(p.x);
        p.y+=beat*s*s*.34;
        float bank=.35; p.xy=mat2(cos(bank),-sin(bank),sin(bank),cos(bank))*p.xy;
        vec3 dir=vec3(-sin(a),0.,cos(a)), side=vec3(cos(a),0.,sin(a));
        vec3 middle=vec3(${centre.x.toFixed(1)},${centre.y.toFixed(1)},${centre.z.toFixed(1)})+side*aPath.x+vec3(0.,aPath.y+sin(uTime*.4+aPath.z)*1.6,0.);
        // One that comes right up to the camera would be a white blade across the picture
        float room=smoothstep(12.,22.,distance(middle,cameraPosition));
        vP=middle+(side*p.x+vec3(0.,p.y,0.)+dir*p.z)*.78*room;
        gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: /* glsl */ `${COMMON} varying vec3 vP;
      void main(){ vec3 c=mix(vec3(.10,.14,.19),vec3(.10,.065,.07),uDawn)+uWarm*beamOn(vP)*.16;
        gl_FragColor=vec4(haze(c,vP),1.); ${OUTPUT} }`,
    }),
  );
  birds.frustumCulled = false;
  return birds;
}

/** Soft light around something bright, without the cost of a full-screen glow */
export function halo(map: Texture, size: number, strength: number) {
  const sprite = new Sprite(
    new SpriteMaterial({
      map,
      color: new Color(1, 0.72, 0.4).multiplyScalar(strength),
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  sprite.scale.setScalar(size);
  sprite.renderOrder = 6;
  return sprite;
}
