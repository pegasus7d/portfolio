/**
 * What every material looks like close up, worked out from its position: no picture files. The live world's own looks
 * are used as they are. New here are the things near the eye: wood, rope, brass, paint, iron, rubber.
 *
 * P is the place in the world, Q the place on the thing itself, N which way it faces, `own` a number of its own for each
 * piece. A look sets diffuseColor and bumpH like the live ones, and also `rough` (0 is a mirror) and `metal`.
 */
import { WORN } from "@/components/harbour/ship";
import { GRASS, PAINT, PLAIN, ROCK } from "@/components/lighthouse/world/materials";
import { MADE_OF } from "./gather.mjs";

/** Rain that has not dried yet: pools in the low places, and a thin film around them */
const WET = /* glsl */ `
  float pool=fbm2(P.xz*1.25+7.)+.30*fbm2(P.xz*5.)-.06, film=smoothstep(.20,.40,pool); pool=smoothstep(.405,.455,pool);
  wetness=max(film*.74,pool)*smoothstep(.35,.75,N.y);`;

const WOOD = /* glsl */ `
  float s=own*97.; vec2 w=vec2(Q.x+s,Q.z+s*3.1); float side=step(.5,abs(Q.y)*40.)*Q.y;
  float wander=fbm2(vec2(w.y*.9,s))*.09, ring=fbm2(vec2((w.x+wander+side)*16.,w.y*.55)), grain=fbm2(vec2((w.x+wander*.6)*120.+ring*5.,w.y*3.1)), hair=vn(vec2(w.x*640.+ring*30.,w.y*16.));
  vec2 k=vec2(w.x*3.1,w.y*.9), kc=floor(k); float knot=length((fract(k)-.5-.3*(vec2(h21(kc),h21(kc+9.))-.5))*vec2(1.,2.6)); knot=smoothstep(.16,.02,knot)*step(.72,h21(kc+4.));
  vec3 base=diffuseColor.rgb*(.72+.5*h21(vec2(s,3.)));
  diffuseColor.rgb=base*(.45+.75*ring)*(.62+.62*grain)*(.86+.22*hair)*(1.-.62*knot);
  float split=smoothstep(.035,.0,abs(vn(vec2(w.x*38.,w.y*1.3))-.5))*smoothstep(.55,.75,fbm2(vec2(w.x*9.,w.y*.8)));
  diffuseColor.rgb*=1.-.72*split;
  bumpH=(grain*.0011+hair*.0003+ring*.0012-split*.0035+knot*.0012); rough=.58+.2*grain;`;

const SALT = /* glsl */ `float salt=smoothstep(.56,.80,fbm2(P.xz*2.3+P.y+31.)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.8+vec3(.035),salt*.5);`;

/** Wood that has been to sea and back: grey where rain and sun reach it, dark at its ends, stained by what stood on it, and rubbed bare at the edges */
const OLD = /* glsl */ `
  float grey=fbm3(P*3.1+own*23.), stain=fbm3(P*1.7+own*5.+11.), rub=fbm3(P*19.+own*3.);
  float lum=dot(diffuseColor.rgb,vec3(.3,.5,.2)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.05,1.,.93)*lum,smoothstep(.34,.64,grey)*.75);
  diffuseColor.rgb*=1.-.62*smoothstep(.46,.68,stain); diffuseColor.rgb*=.74+.5*rub;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.066,.028),smoothstep(.62,.80,fbm2(vec2((P.x+P.z)*26.,P.y*1.6+own*7.))+.1*rub)*.55);`;

/** Oil paint on boards: brush lines, chips down to the wood, rust or dirt running down */
const PAINTED = /* glsl */ `
  float brush=vn(vec2(P.y*9.+own*40.,(P.x+P.z)*230.))*.5+vn(vec2(P.y*4.,(P.x+P.z)*90.))*.5, broad=fbm3(P*2.1+own*9.), chip=fbm3(P*13.+own*31.);
  float worn=smoothstep(.635,.665,chip*.62+broad*.42), run=fbm2(vec2((P.x+P.z)*13.,P.y*.8+own*7.));
  vec3 paint=diffuseColor.rgb*(.86+.22*broad)*(.95+.08*brush);
  paint=mix(paint,paint*vec3(.58,.47,.36),smoothstep(.5,.78,run)*.55);
  diffuseColor.rgb=mix(paint,vec3(.12,.075,.045)*(.6+chip),worn);
  bumpH=brush*.00045+(1.-worn)*.0011+broad*.001; rough=mix(.36+.16*brush,.85,worn);`;

const IRON = /* glsl */ `
  float pit=fbm3(Q*38.+own*17.), rust=smoothstep(.42,.66,fbm3(Q*7.+own*50.)+.25*pit);
  diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.5*pit),vec3(.20,.075,.026)*(.45+1.1*pit),rust);
  metal=.75*(1.-rust); rough=mix(.42,.88,rust)+.1*pit; bumpH=pit*.0016+rust*.0009;`;

const NEW_LOOKS = {
  wood: `${WOOD}${WET}${SALT}`,
  // Indoors: dry, and rubbed smooth by hands and wax
  desk: `${WOOD} bumpH*=.45; rough=.34+.22*grain;`,
  planks: `${WOOD}${WET}${SALT}`,
  tar: /* glsl */ `float t=fbm3(P*30.); diffuseColor.rgb=vec3(.010,.009,.009)*(.7+.8*t); rough=.28+.3*t; bumpH=t*.0012;${WET}`,
  rope: /* glsl */ `float f=vn(vec2(Q.x*900.+Q.y*700.,Q.z*900.)), d=fbm3(Q*16.+own*9.); diffuseColor.rgb*=(.55+.6*f)*(.55+.75*d); rough=.92; bumpH=f*.0008;`,
  brass: /* glsl */ `float t=fbm3(Q*21.+own*13.), sc=vn(vec2(Q.y*700.,atan(Q.x,Q.z)*9.)); float dull=smoothstep(.42,.68,t);
    diffuseColor.rgb=mix(vec3(.83,.56,.24),vec3(.25,.155,.065),dull*.8)*(.9+.15*sc); metal=1.-.35*dull; rough=.20+.34*dull+.1*sc; bumpH=sc*.00012+t*.0005;`,
  painted: PAINTED,
  iron: `${IRON}${WET}`,
  rubber: /* glsl */ `float t=fbm3(Q*9.+own*7.), g=smoothstep(.1,.0,abs(fract(atan(Q.y,Q.x)*6.)-.5)-.33); diffuseColor.rgb=vec3(.020,.020,.022)*(.6+1.1*t); rough=.62+.25*t; bumpH=t*.003-g*.006;`,
  cloth: /* glsl */ `vec2 c=Q.xy*700.; float weave=.5+.5*sin(c.x)*sin(c.y), t=fbm3(Q*6.+own*3.); diffuseColor.rgb*=(.75+.3*weave)*(.6+.7*t); rough=.95; bumpH=weave*.0005;`,
  paper: /* glsl */ `float t=fbm2(Q.xz*9.+own), f=vn(Q.xz*300.); diffuseColor.rgb*=vec3(1.,.93,.78)*(.80+.3*t)*(.95+.07*f); rough=.9; bumpH=f*.0002;`,
  // A crate: boards of wood, and its mark pressed on with ink that has worn
  crate: `${WOOD}${OLD}${SALT}`,
  ink: "diffuseColor.rgb=vec3(.012,.014,.022); rough=.7;",
};
/** The sea breaks on the foot of the island. From a deck the water itself is too flat to show it, so it is seen on the rock. */
const SURF = /* glsl */ `
  float wash=smoothstep(2.1,.3,P.y+2.4*fbm2(vec2(atan(P.z,P.x)*26.,P.y*.8+3.))-.9)*smoothstep(.34,.58,fbm3(P*1.1+2.));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.68,.74),wash*.9); rough=mix(rough,.8,wash);`;
const LIVE_LOOKS = {
  plain: PLAIN,
  worn: `${WORN} rough=.55; metal=.05;`,
  rock: `${ROCK} rough=mix(.9,.28,wet); ${SURF}`,
  paint: `${PAINT} rough=.7;`,
  grass: `${GRASS} rough=1.;`,
};

const cases = Object.entries({ ...LIVE_LOOKS, ...NEW_LOOKS })
  .map(([name, look]) => `case ${MADE_OF[name]}: { ${look} } break;`)
  .join("\n");

export const LOOKS = /* glsl */ `
vec4 diffuseColor; float bumpH, rough, metal, wetness;
void look(int kind, vec3 P, vec3 N, vec3 Q, float own, vec3 colour){
  diffuseColor=vec4(colour,1.); bumpH=0.; rough=.8; metal=0.; wetness=0.;
  switch(kind){ ${cases} default: break; }
}`;
