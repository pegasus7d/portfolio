export const VERTEX = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

/**
 * A lighthouse over the sea, drawn in one pass with no textures.
 * The beam is a real cone in 3D: it stretches across the frame, flares as it
 * turns to the viewer, lights the water it hits and shows in its reflection.
 */
export const FRAGMENT = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 uRes;
uniform float uTime, uAngle, uDawn, uScroll;
uniform vec2 uLamp;     // lamp on screen, y up, in frame heights
uniform float uHorizon; // horizon on screen
uniform float uSize;    // tower scale
uniform vec2 uMouse;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*noise(p); p = p*2.03+vec2(17.1,9.2); a *= .5; } return s; }

const float FOCAL = 1.25;
vec3 rayFor(vec2 uv){ return normalize(vec3(uv.x, uv.y - uHorizon, FOCAL)); }

// Light scattered along a view ray by one beam
float beamAlong(vec3 ro, vec3 rd, vec3 lamp, vec3 b){
  vec3 w = ro - lamp;
  float k = dot(rd, b), d = dot(rd, w), e = dot(b, w);
  float den = max(1. - k*k, .004);
  float t = max((k*e - d)/den, 0.);
  float s = max((e - k*d)/den, 0.);
  float gap = length(w + rd*t - b*s);
  float width = .10 + s*.052;
  float core = exp(-pow(gap/width, 2.) * 1.6);
  float fall = 1./(1. + s*.30) * smoothstep(0., .5, s);
  // dissolve before it reaches the viewer, instead of ending in a blunt edge
  float near = smoothstep(0., 11., t) * smoothstep(13., 6., s);
  return core * fall / sqrt(den) * near * .82;
}
vec3 beamDir(float a){ return normalize(vec3(sin(a), -.035, -cos(a))); }

vec3 skyColor(vec3 rd){
  float h = clamp(rd.y, 0., 1.);
  vec3 night = mix(vec3(.036,.080,.140), vec3(.004,.009,.024), pow(h, .42));
  vec3 dawn = mix(vec3(.98,.56,.34), vec3(.20,.29,.50), pow(h*1.5, .5));
  dawn = mix(dawn, vec3(.07,.11,.25), smoothstep(.2, .7, h));
  return mix(night, dawn*.62, uDawn);
}
float stars(vec3 rd){
  vec2 q = rd.xy/max(rd.z,.1)*70.; vec2 c = floor(q); float r = hash(c);
  vec2 o = vec2(hash(c+3.1), hash(c+7.7))*.7+.15;
  float tw = .65 + .35*sin(uTime*(.6+r*2.)+r*40.);
  return smoothstep(.09*r+.015, 0., length(fract(q)-o)) * step(.915, r) * tw * smoothstep(.02, .3, rd.y) * (.35 + 1.1*fract(r*57.));
}
float box(vec2 p, vec2 b){ vec2 d = abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }

// Everything solid, in tower units with the lamp at the origin
float tower(vec2 p){
  float y = p.y;
  float wide = mix(.058, .105, clamp((-y-.12)/.95, 0., 1.));
  float body = max(abs(p.x)-wide, max(y+.12, -y-1.12));
  float gallery = box(p-vec2(0,-.105), vec2(.098,.013));
  float rail = max(box(p-vec2(0,-.068), vec2(.092,.028)), -min(box(p-vec2(0,-.073), vec2(.088,.017)), 1.));
  float posts = max(abs(abs(p.x)-.046)-.005, abs(y+.005)-.09);
  float roof = max(abs(p.x)-(.068-(y-.075)*.95), max(.075-y, y-.142));
  float tip = max(abs(p.x)-.004, max(.13-y, y-.215));
  return min(min(min(body, gallery), min(rail, posts)), min(roof, tip));
}
float house(vec2 p){
  p -= vec2(-.30,-1.03);
  float wall = box(p, vec2(.13,.075));
  float roof = max(p.y-.165, max(abs(p.x)-(.165-(p.y-.07)*1.3), .07-p.y));
  float chimney = box(p-vec2(.07,.15), vec2(.014,.04));
  return min(min(wall, roof), chimney);
}
float cliff(vec2 p){
  float top = -1.10 - smoothstep(.32, 1.35, abs(p.x+.12))*.62 - smoothstep(1.2, 2.6, abs(p.x+.1))*.7;
  float rough = (fbm(vec2(p.x*5.+3., 2.))-.5)*.16*smoothstep(.22,.7,abs(p.x+.1)) + (noise(vec2(p.x*26.,1.))-.5)*.024;
  return p.y - top - rough;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - .5*uRes)/uRes.y;
  vec2 drift = uMouse*vec2(.012,.008);
  uv += drift;
  uv.y -= uScroll*.10;
  vec3 rd = rayFor(uv);
  vec3 ro = vec3(0.);
  vec3 lamp = rayFor(uLamp)*12.;
  float sea = -.62;

  vec3 b1 = beamDir(uAngle), b2 = beamDir(uAngle+3.14159);
  float power = mix(1., .22, uDawn);
  vec3 warm = vec3(1.,.86,.62), cool = vec3(.62,.80,1.);
  vec3 col;

  if(rd.y > 0.){
    col = skyColor(rd);
    col += stars(rd)*vec3(.85,.92,1.)*(1.-uDawn);
    vec2 cp = rd.xz/(rd.y+.16);
    float cloud = smoothstep(.46,.86,fbm(cp*.75+vec2(uTime*.006,0.)));
    col = mix(col, mix(vec3(.030,.050,.085), vec3(.95,.50,.38), uDawn), cloud*mix(.55,.42,uDawn)*smoothstep(.0,.16,rd.y));
    float sun = max(dot(rd, normalize(vec3(-.02,.045,1.))),0.);
    col += uDawn*(vec3(1.,.62,.34)*pow(sun,22.)*.55 + vec3(1.,.86,.62)*pow(sun,900.)*1.6);
  } else {
    float t = sea/rd.y;
    vec3 pos = ro + rd*t;
    float far = smoothstep(2., 34., t);
    vec2 wq = pos.xz*vec2(1.5,2.6);
    float e = .06;
    vec2 flow = vec2(uTime*.10, uTime*.24);
    float n0 = fbm(wq+flow), nx = fbm(wq+flow+vec2(e,0.)), nz = fbm(wq+flow+vec2(0.,e));
    vec3 n = normalize(vec3((n0-nx)/e*.20, 1., (n0-nz)/e*.20)*vec3(1.-far*.75,1.,1.-far*.75));
    vec3 rf = reflect(rd, n); rf.y = abs(rf.y);
    float fres = .04 + .96*pow(1.-max(dot(-rd,n),0.),5.);
    col = mix(mix(vec3(.004,.012,.022), vec3(.06,.10,.17), uDawn), skyColor(rf), clamp(fres,0.,1.)*.9);
    // the beam in the water, and the pool of light where it lands
    float rb = beamAlong(pos, rf, lamp, b1) + beamAlong(pos, rf, lamp, b2);
    col += warm*rb*.42*power;
    vec3 tl = normalize(pos-lamp);
    float spot = pow(max(max(dot(tl,b1),dot(tl,b2)),0.), 260.);
    col += warm*spot*(.35+n0)*.60*power;
    vec3 toLamp = normalize(lamp-pos);
    col += warm*pow(max(dot(rf,toLamp),0.),420.)*.9*power;
    float sun = max(dot(rf, normalize(vec3(-.02,.045,1.))),0.);
    col += uDawn*vec3(1.,.58,.32)*pow(sun,60.)*.9;
    col = mix(col, skyColor(vec3(0.,.004,1.)), far*.72);
  }

  // air: haze that only shows where light crosses it
  float mist = .55 + .75*fbm(uv*vec2(2.2,3.4)+vec2(uTime*.022,uTime*.008));
  float bm = beamAlong(ro, rd, lamp, b1) + beamAlong(ro, rd, lamp, b2);
  col += mix(warm, cool, .25)*bm*mist*power;

  // land, lit a little by its own lamp
  vec2 tp = (uv-uLamp)/uSize;
  float px = 1.5/uRes.y/uSize;
  float land = cliff(tp);
  vec3 rock = mix(vec3(.006,.009,.015), vec3(.05,.045,.065), uDawn);
  rock += (fbm(tp*vec2(9.,14.))-.45)*mix(.010,.05,uDawn)*smoothstep(-1.6,-1.1,tp.y);
  col = mix(col, rock, smoothstep(px,-px,land));
  float solid = min(tower(tp), house(tp));
  float side = smoothstep(-.1,.1,tp.x);
  vec3 stone = mix(vec3(.020,.026,.038), vec3(.30,.20,.19), uDawn)*(1.-.55*side);
  stone += warm*exp(-max(-tp.y,0.)*7.)*.10*power;
  float band = step(.5, fract((tp.y+.12)*2.1))*step(tp.y,-.12);
  stone = mix(stone, stone*.42, band);
  col = mix(col, stone, smoothstep(px,-px,solid));
  vec2 win = tp-vec2(-.33,-1.03);
  col += vec3(1.,.66,.30)*smoothstep(px,-px,box(win,vec2(.022,.026)))*mix(.95,.2,uDawn);

  // the lamp itself, and the flare when it looks at you
  float facing = max(max(b1.z*-1., b2.z*-1.),0.);
  float r = length((uv-uLamp)*vec2(1.,1.05));
  float flare = pow(facing, 26.);
  col += warm*(exp(-r*r/(uSize*uSize*.0022))*1.6 + .010/(r+.018)*(.35+flare*3.4))*power;
  col += warm*flare*exp(-abs(uv.y-uLamp.y)*95.)*exp(-abs(uv.x-uLamp.x)*3.2)*.55*power;

  col = 1.-exp(-col*1.55);
  col = pow(col, vec3(.92));
  float vig = smoothstep(1.25,.25,length(uv*vec2(.72,1.)));
  col *= mix(.72,1.,vig);
  col += (hash(gl_FragCoord.xy+fract(uTime))-.5)/210.;
  color = vec4(col,1.);
}`;
