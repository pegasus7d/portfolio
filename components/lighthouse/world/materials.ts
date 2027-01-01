import { MeshStandardMaterial } from "three";
import type { MeshStandardMaterialParameters } from "three";
import { COMMON } from "./glsl";
import type { Shared } from "./glsl";
import { CLOSE_BY, SINKING, TUFTS } from "./grass";

/**
 * three.js's own lighting and shadows, with three things added: colour and
 * bumps worked out from position (P in the world, Q on the object itself; no image files), the lamp's light, and haze.
 */
export function surface(u: Shared, name: string, params: MeshStandardMaterialParameters, look: string, sway = false) {
  const material = new MeshStandardMaterial(params);
  material.customProgramCacheKey = () => name;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vPos;\nvarying vec3 vNor;\nvarying vec3 vOwn;\nuniform float uTime, uGrass, uCloseBy;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        ${
          sway
            ? `int tuft = gl_InstanceID-${CLOSE_BY}; float wide = tuft < 0 ? 1. : 1./uGrass;
          float stands = tuft < 0 ? uCloseBy : clamp((uGrass*${1 + SINKING}-float(tuft)/${TUFTS}.)*${1 / SINKING}., 0., 1.);
          // The ones that stay are wider, so the meadow keeps its green
          transformed *= stands*vec3(wide, 1., wide);`
            : ""
        }
        ${sway ? "vec4 root = instanceMatrix*vec4(0.,0.,0.,1.); float w = sin(uTime*1.6+root.x*.35+root.z*.22)+.5*sin(uTime*3.1+root.x*1.3); transformed.xz += vec2(.16,.07)*w*position.y*position.y;" : ""}`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 wp = vec4(transformed,1.); vec3 wn = objectNormal;
        #ifdef USE_INSTANCING
          wp = instanceMatrix*wp; wn = mat3(instanceMatrix)*wn;
        #endif
        vOwn = transformed; vPos = (modelMatrix*wp).xyz; vNor = normalize(mat3(modelMatrix)*wn);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vPos;\nvarying vec3 vNor;\nvarying vec3 vOwn;\n${COMMON}\nuniform float uEdge;\nfloat bumpH = 0.;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n{ vec3 P=vPos, N=normalize(vNor), Q=vOwn; ${look} }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        { vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec2 g=vec2(dFdx(bumpH),dFdy(bumpH));
          vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1);
          vec3 grad=sign(det)*(g.x*r1+g.y*r2);
          normal=normalize(max(abs(det),1e-6)*normal-grad); }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        { vec3 L=normalize(uLamp-vPos); vec3 Nw=normalize((vec4(normal,0.)*viewMatrix).xyz);
          float face=max(dot(Nw,L),0.)*.8+.2; float r=length(uLamp-vPos);
          // In the morning a thin edge of light runs along the side where the sun is
          vec3 eye=normalize(cameraPosition-vPos), side=normalize(uSun-eye*dot(uSun,eye));
          float edge=pow(1.-max(dot(Nw,eye),0.),3./uEdge)*smoothstep(.1,.8,dot(Nw,side))*uEdge*${name === "rock" || name === "grass" ? "0.3" : "0.8"};
          totalEmissiveRadiance += diffuseColor.rgb*vec3(3.,1.45,.55)*edge*uDawn;
          totalEmissiveRadiance += diffuseColor.rgb*uWarm*(beamOn(vPos)*face + 5./(6.+r*r)*mix(1.,.15,uDawn)); }`,
      )
      .replace(
        "#include <opaque_fragment>",
        "#include <opaque_fragment>\ngl_FragColor.rgb = haze(gl_FragColor.rgb, vPos);",
      );
  };
  return material;
}

/** Layered, cracked rock with grass where it is flat and wet stone near the water */
export const ROCK = /* glsl */ `
  float big=fbm3(P*.16), mid=fbm3(P*.7+3.), fine=fbm3(P*3.1+9.);
  float layer=vn(vec2(P.y*1.5+big*3.4, 3.7)), thin=vn(vec2(P.y*5.2+mid*3., 9.1));
  vec3 c=mix(vec3(.17,.155,.145), vec3(.40,.365,.32), layer*.62+mid*.38);
  c*=.62+.62*thin*.6+.45*fine;
  c=mix(c, vec3(.36,.27,.17), smoothstep(.58,.76,big)*.35);
  float crack=smoothstep(.0,.075,abs(mid-.47)); c*=.5+.5*crack;
  float flat1=smoothstep(.70,.90,N.y+(fine-.45)*.32)*smoothstep(3.4,6.,P.y+mid*2.);
  vec3 grass=mix(vec3(.060,.082,.032), vec3(.165,.172,.075), fbm2(P.xz*.55)*.9+fine*.35);
  c=mix(c,grass,flat1);
  float wet=1.-smoothstep(.2,2.4,P.y+mid*1.6-.5); c*=mix(1.,.36,wet);
  diffuseColor.rgb=c;
  bumpH=(fine*.34+mid*.55+thin*.20-(1.-crack)*.16)*mix(1.,.35,flat1);`;

export const PAINT = /* glsl */ `
  float y=P.y-uLamp.y; float grime=fbm2(vec2(atan(P.x,P.z)*7., P.y*.22)); float fine=fbm3(P*4.);
  diffuseColor.rgb*=.76+.34*fine;
  diffuseColor.rgb=mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.50,.44,.38), smoothstep(.46,.78,grime)*.65);
  float course=smoothstep(.0,.05,abs(fract(P.y*1.35)-.5)-.44); diffuseColor.rgb*=1.-.16*course;
  bumpH=fine*.05-course*.02;`;

export const PLAIN = /* glsl */ `float fine=fbm3(P*5.); diffuseColor.rgb*=.7+.55*fine; bumpH=fine*.05;`;
export const GRASS = /* glsl */ `diffuseColor.rgb*=.55+.9*vn(P.xz*.6);`;
