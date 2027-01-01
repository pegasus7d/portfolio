import { Color, Matrix3, Vector2, Vector3 } from "three";
import type { IUniform } from "three";

/** Shared by every material, so one change moves the light everywhere at once. */
export const shared = () => ({
  uTime: { value: 0 },
  uDawn: { value: 0 },
  uLamp: { value: new Vector3() },
  uBeamA: { value: new Vector3(1, 0, 0) },
  uBeamB: { value: new Vector3(-1, 0, 0) },
  uSun: { value: new Vector3(-0.6, 0.5, -0.4).normalize() },
  uWarm: { value: new Color(1, 0.8, 0.52) },
  /** The size of the picture in points that are drawn */
  uRes: { value: new Vector2(1, 1) },
  /** 0 is a calm night, 1 is the worst of the storm */
  uStorm: { value: 0 },
  /** Lightning far away, 0 to 1 */
  uFlash: { value: 0 },
  /** How bright the beam lies on the water. Less where words stand on it. */
  uPool: { value: 1 },
  /** How far the sky has turned. The stars go around with the hours. */
  uTurn: { value: new Matrix3() },
  /** 1 when the real stars are there, and the made up ones step back */
  uStars: { value: 0 },
  /** How strong and wide the edge of light is that the morning sun gives to things. More for what must be found at once. */
  uEdge: { value: 1 },
  /** The share of the grass that is drawn, 0 to 1. Less from far away, see grass.ts. */
  uGrass: { value: 1 },
  /** 1 when the tufts in front of the opening camera are there */
  uCloseBy: { value: 1 },
});
export type Shared = ReturnType<typeof shared> & Record<string, IUniform>;

export const COMMON = /* glsl */ `
uniform float uTime, uDawn, uStorm, uFlash, uPool;
uniform vec3 uLamp, uBeamA, uBeamB, uSun, uWarm;

float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p = fract(p*.1031); p += dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm2(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }
float fbm3(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn3(p); p=p*2.03+7.3; a*=.5; } return s; }

/** Long waves. swell() in weather.ts is the same sum, so a boat rides the water you see. */
float swell(vec2 p){ return uStorm*(1.5*sin(p.x*.085+p.y*.040+uTime*1.05)+.95*sin(p.y*.150-p.x*.060+uTime*1.35)+.45*sin(p.x*.270+p.y*.210+uTime*1.90)); }

/** The light around the moon or the sun. In the morning it is strong, and stays close to the sun. */
vec3 glowAt(vec3 d){
  float s = max(dot(d,uSun),0.);
  return (1.-uStorm*.9*(1.-uDawn))*mix(vec3(.045,.065,.095)*pow(s,10.), vec3(1.3,.50,.16)*(pow(s,46.)*.75+pow(s,9.)*.10), uDawn);
}
/** Sky without stars, clouds and that glow. Also the colour of haze close by. */
vec3 skyAir(vec3 d){
  float h = clamp(d.y,0.,1.);
  vec3 night = mix(vec3(.026,.056,.098), vec3(.0022,.0050,.0150), pow(h,.40));
  // Orange only low around the sun, rose along the rest of the horizon, and violet above
  vec3 low = mix(vec3(.50,.245,.285), vec3(.80,.33,.15), smoothstep(.55,.97,dot(d,uSun)));
  vec3 dawn = mix(low, vec3(.205,.160,.335), pow(clamp(h*1.9,0.,1.),.45));
  dawn = mix(dawn, vec3(.035,.06,.15), smoothstep(.18,.75,h));
  vec3 c = mix(night, dawn*.62, uDawn);
  c = mix(c, mix(vec3(.017,.025,.034), vec3(.0030,.0050,.0085), pow(h,.35)), uStorm*.94*(1.-uDawn));
  // Behind the clouds, low over the water, and never the whole sky
  c += vec3(.060,.073,.100)*uFlash*exp(-h*6.5)*smoothstep(.45,1.,dot(normalize(d.xz+1e-4),vec2(.985,.17)));
  return c;
}
vec3 skyBase(vec3 d){ return skyAir(d)+glowAt(d); }
/** The stars go out with the first light, long before the sky is pink */
float starlight(){ return 1.-smoothstep(0.,.35,uDawn); }
/** Warm light from the two turning beams, landing on a point */
float beamOn(vec3 p){
  vec3 d = p-uLamp; float r = length(d); d /= max(r,.001);
  float a = max(dot(d,uBeamA), dot(d,uBeamB));
  return smoothstep(.978,.9995,a) * 9. / (1.+r*.055) * mix(1.,.12,uDawn);
}
vec3 haze(vec3 col, vec3 p){
  vec3 v = p-cameraPosition; float r = length(v); vec3 d = v/max(r,.001);
  // Haze lies along the water. Looking straight down from high up there is little of it in the way.
  float clear = smoothstep(55.,170.,cameraPosition.y)*smoothstep(.6,.95,-d.y);
  float far = (1.-exp(-r*mix(.0011,.0013,uDawn)))*(1.-.85*clear);
  float low = (1.-exp(-r*.010))*exp(-max(p.y,0.)*.17)*.22*(1.-.8*clear);
  // The sun shines through a lot of air far away, but never through a tower close by
  vec3 to = vec3(d.x,max(d.y,.015),d.z);
  return mix(col, skyAir(to)+glowAt(to)*mix(1.,smoothstep(140.,900.,r),uDawn), clamp(far+low,0.,1.));
}`;
