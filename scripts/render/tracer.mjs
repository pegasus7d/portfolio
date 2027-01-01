/**
 * The picture itself: rays of light followed through the real 3D world, many for every dot. Runs on the graphics chip
 * of this Mac while a picture is made, never at a visitor. One pass adds one ray to every dot.
 */
import { COMMON } from "@/components/lighthouse/world/glsl";
import { MADE_OF } from "./gather.mjs";
import { LOOKS } from "./looks.mjs";

export const MOST_LAMPS = 72,
  ACROSS = 4096,
  MOST_MARKS = 8;

const READ = /* glsl */ `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uTree, uShapes, uSkins, uFrames, uShore, uMarks;
uniform vec3 uEye, uMoon; uniform mat3 uTurn; uniform vec2 uSize, uShift; uniform float uLens, uFocus, uOpen, uSkyLight, uGlow, uBeam, uMist, uFog;
uniform int uRound, uLamps; uniform vec4 uLampAt[${MOST_LAMPS}]; uniform vec3 uLampIs[${MOST_LAMPS}];
#define cameraPosition uEye
layout(location=0) out vec4 oLight; layout(location=1) out vec4 oSkin; layout(location=2) out vec4 oShape;
vec4 at(sampler2D t, int i){ return texelFetch(t, ivec2(i%${ACROSS}, i/${ACROSS}), 0); }

uvec4 seed;
float rnd(){ seed=seed*1664525u+1013904223u; seed.x+=seed.y*seed.w; seed.y+=seed.z*seed.x; seed.z+=seed.x*seed.y; seed.w+=seed.y*seed.z; seed^=seed>>16u; seed.x+=seed.y*seed.w; return float(seed.x>>8u)/16777216.; }
`;

const HIT = /* glsl */ `
struct Hit { float t; int id; vec2 uv; };
float reach(vec3 lo, vec3 hi, vec3 ro, vec3 inv, float most){ vec3 a=(lo-ro)*inv, b=(hi-ro)*inv, n=min(a,b), f=max(a,b); float s=max(max(n.x,n.y),max(n.z,0.)), e=min(min(f.x,f.y),min(f.z,most)); return s<=e ? s : 1e30; }
/** The nearest thing on the way. With "shade" it only asks if anything is there, and looks through glass and lamps. */
Hit follow(vec3 ro, vec3 rd, float most, bool shade){
  vec3 inv=1./(rd+vec3(equal(rd,vec3(0.)))*1e-9); Hit h=Hit(most,-1,vec2(0.)); int stack[40]; int top=0, node=0;
  for(int guard=0; guard<700; guard++){
    vec4 a=at(uTree,node*4), b=at(uTree,node*4+1), c=at(uTree,node*4+2), d=at(uTree,node*4+3);
    float l=reach(a.xyz,b.xyz,ro,inv,h.t), r=reach(c.xyz,d.xyz,ro,inv,h.t);
    int next=-1;
    for(int side=0; side<2; side++){
      bool left=(l<=r)==(side==0); float t=left?l:r; if(t>=1e30||t>h.t) continue;
      int first=int(left?a.w:c.w), many=int(left?b.w:d.w);
      if(many==0){ if(next<0) next=first; else if(top<40) stack[top++]=first; continue; }
      for(int i=first;i<first+many;i++){
        vec4 p=at(uShapes,i*3); int kind=int(p.w); if(shade&&(kind==${MADE_OF.glass}||kind==${MADE_OF.bulb}||kind==${MADE_OF.glow}||kind==${MADE_OF.water}||kind==${MADE_OF.ink})) continue;
        vec3 e1=at(uShapes,i*3+1).xyz, e2=at(uShapes,i*3+2).xyz, q=cross(rd,e2); float det=dot(e1,q); if(abs(det)<1e-12) continue;
        vec3 s=ro-p.xyz; float u=dot(s,q)/det; if(u<0.||u>1.) continue; vec3 k=cross(s,e1); float v=dot(rd,k)/det; if(v<0.||u+v>1.) continue;
        float z=dot(e2,k)/det; if(z>1e-5&&z<h.t){ h=Hit(z,i,vec2(u,v)); if(shade) return h; }
      }
    }
    if(next>=0){ node=next; continue; }
    if(top==0) break; node=stack[--top];
  }
  return h;
}
bool open(vec3 from, vec3 to){ vec3 d=to-from; float r=length(d); return follow(from,d/r,r-.004,true).id<0; }`;

const AIR = /* glsl */ `
/** The night sky of the live world, with finer clouds and quieter stars */
/** The colour of the air itself: deeper and bluer than on the home page, where words need it quieter */
vec3 air(vec3 d){ return skyBase(vec3(d.x,max(d.y,.004),d.z))*vec3(1.05,1.45,1.9); }
/** Thick fog before dawn: grey blue low over the water, darker above */
vec3 foggy(vec3 d){ return mix(vec3(.034,.078,.138),vec3(.010,.026,.052),pow(clamp(d.y*1.7,0.,1.),.6)); }
vec3 heaven(vec3 d, bool seen){
  if(uFog>0.) return foggy(d);
  vec3 c=air(d);
  if(d.y<=0.) return c;
  vec2 q=d.xz/(d.y+.16); vec2 bend=vec2(fbm2(q*.8+3.),fbm2(q*.8+17.)); float n=fbm2(q*1.3+bend*1.9)*.72+fbm2(q*4.6+bend*3.)*.28;
  float cloud=smoothstep(.44,.72,n)*smoothstep(.02,.2,d.y), lit=smoothstep(.72,.40,fbm2(q*1.3+bend*1.9+uMoon.xz*.16));
  c=mix(c,mix(vec3(.005,.011,.024),vec3(.040,.074,.130),lit),cloud*.7);
  if(seen){
    vec3 a=abs(d); vec2 f=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?vec2(d.z/a.x,d.y/a.x):vec2(d.x/a.z,d.y/a.z));
    for(int k=0;k<2;k++){ float fine=k==0?70.:170.; vec2 g=f*fine, id=floor(g); float r=h21(id+.5+float(k)*40.); vec2 o=vec2(h21(id+3.1),h21(id+7.7))*.6+.2;
      float size=(k==0?.055:.07)*(.5+fract(r*57.)), star=smoothstep(size,0.,length(fract(g)-o))*step(k==0?.90:.86,r);
      c+=mix(vec3(.72,.84,1.),vec3(1.,.86,.68),step(.8,fract(r*31.)))*star*(k==0?2.6:.9)*pow(fract(r*91.),2.)*smoothstep(.03,.3,d.y)*(1.-cloud); }
  }
  return c;
}
/** How thick the mist is somewhere: it lies on the water in banks */
float mistAt(vec3 p){ return exp(-max(p.y,0.)*.11)*(.35+1.3*smoothstep(.3,.75,fbm3(vec3(p.x*.022,p.y*.06,p.z*.022)+5.))); }
/** Light that mist sends to the eye: a halo around each lamp, worked out exactly, and the beam of the lighthouse */
vec3 glowing(vec3 ro, vec3 rd, float far){
  vec3 sum=vec3(0.);
  for(int i=0;i<uLamps;i++){ vec3 w=uLampAt[i].xyz-ro; float m=dot(w,rd), gap=sqrt(max(dot(w,w)-m*m,1e-5)+uLampAt[i].w*uLampAt[i].w); sum+=uLampIs[i]*(atan((far-m)/gap)-atan(-m/gap))/gap; }
  sum*=uGlow;
  vec3 w=uLamp-ro; float m=dot(w,rd), gap=sqrt(max(dot(w,w)-m*m,1.5)+uFog*800.); sum+=uWarm*uBeam*.0011*(atan((far-m)/gap)-atan(-m/gap))/gap;
  // Fog makes a soft ball of light out of the lamp, where the two beams begin
  if(uFog>0.&&m<far+60.) sum+=uWarm*uBeam*.00042*exp(-max(dot(w,w)-m*m,0.)/22.);
  // The two beams: one random place on the way through each, most often where the eye passes closest to its middle
  for(int k=0;k<2;k++){ vec3 way=k==0?uBeamA:uBeamB; float c=dot(rd,way), d1=dot(rd,w), d2=dot(way,w), den=max(1.-c*c,1e-4), s=clamp((c*d1-d2)/den,0.,420.), t=clamp(dot(uLamp+way*s-ro,rd),0.,1200.);
    float width=(.22+s*.022)*(1.+uFog*14.), near=width/sqrt(den)*.9, a=atan(-t/near), b=atan((far-t)/near); if(b<=a) continue;
    float x=near*tan(mix(a,b,rnd())), pdf=near/((b-a)*(x*x+near*near)); vec3 p=ro+rd*(x+t), d=p-uLamp; float r=dot(d,way); if(r<(uFog>0.?0.:.4)) continue; float off=length(d-way*r), wide=(.20+r*.020)*(1.+uFog*14.);
    float dust=.35+1.25*fbm3(p*vec3(.06,.10,.06)+3.); sum+=uWarm*uBeam*(exp(-off*off/(wide*wide))+.05*exp(-off/(wide*3.)))*exp(-r/110.)/(wide*wide+r*.35+1.)*.0042*dust/pdf; }
  return sum;
}
/** Haze takes a part of what is far away and gives the colour of the sky low over the water for it */
float hazy(vec3 ro, vec3 rd, float far){ float mid=min(far,400.)*(.35+.3*rnd()); return 1.-exp(-far*(uMist*(.0016+.0035*mistAt(ro+rd*mid))+uFog*(.55+.6*fbm3((ro+rd*mid)*.09+7.)))); }`;

const LIGHT = /* glsl */ `
vec3 about(vec3 n, vec3 v){ vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))); return t*v.x+cross(n,t)*v.y+n*v.z; }
/** How a surface sends light from l to v: a rough mirror on top of a dull base */
vec3 sends(vec3 l, vec3 v, vec3 n, vec3 skin, vec3 f0, float r, float dull){
  float nl=dot(n,l), nv=max(dot(n,v),1e-3); if(nl<=0.) return vec3(0.);
  vec3 h=normalize(l+v); float nh=max(dot(n,h),0.), a=max(r*r,.0016), a2=a*a, d=nh*nh*(a2-1.)+1., k=(r+1.)*(r+1.)/8.;
  float g=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.); vec3 f=f0+(1.-f0)*pow(1.-max(dot(h,v),0.),5.);
  return (skin*dull/3.14159*(1.-f)+f*(a2/(3.14159*d*d))*g)*nl;
}
/** Light that comes straight from a lamp, the moon or the beam. One lamp is asked each time, the strong ones more often. */
vec3 direct(vec3 p, vec3 g, vec3 v, vec3 n, vec3 skin, vec3 f0, float r, float dull, bool beam){
  vec3 sum=vec3(0.), from=p+g*.003, best=vec3(0.); float total=0.; int chosen=-1;
  for(int i=0;i<uLamps;i++){ vec3 d=uLampAt[i].xyz-p; float q=dot(d,d); d/=sqrt(q); if(dot(d,g)<=0.) continue;
    // A lamp has a size: on a smooth surface its picture is never smaller than that
    float soft=min(1.,sqrt(r*r+.5*uLampAt[i].w/sqrt(q))); vec3 c=uLampIs[i]/q*sends(d,v,n,skin,f0,soft,dull); float w=max(c.r,max(c.g,c.b)); if(w<=0.) continue;
    total+=w; if(rnd()*total<w){ chosen=i; best=c/w; } }
  if(chosen>=0){ vec3 j=normalize(vec3(rnd(),rnd(),rnd())*2.-1.)*uLampAt[chosen].w; if(open(from,uLampAt[chosen].xyz+j)) sum+=best*total; }
  vec3 m=normalize(uSun+(vec3(rnd(),rnd(),rnd())-.5)*.045); if(dot(m,g)>0.){ vec3 c=uMoon*sends(m,v,n,skin,f0,max(r,.16),dull); if(max(c.r,c.b)>1e-5&&follow(from,m,900.,true).id<0) sum+=c; }
  if(beam){ float b=beamOn(p); if(b>0.){ vec3 d=normalize(uLamp-p); if(dot(d,g)>0.&&open(from,uLamp-d*2.4)) sum+=uWarm*b*2.*sends(d,v,n,skin,f0,max(r,.2),dull); } }
  return sum;
}
float ripple(vec2 p){ float s=0., a=1.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.62,1.17,-1.17,1.62)*p+vec2(3.7,9.1); a*=.52; } return s; }
float edgeAt(vec2 p){ float n=float(textureSize(uShore,0).x), a=fract(atan(p.y,p.x)/6.2831853)*n; return mix(texelFetch(uShore,ivec2(int(a),0),0).r,texelFetch(uShore,ivec2((int(a)+1)%int(n),0),0).r,fract(a)); }

vec3 path(vec3 ro, vec3 rd){
  vec3 sum=vec3(0.), left=vec3(1.); bool clear=true, lamps=true; int bounce=0;
  oSkin=vec4(0.,0.,0.,1.); oShape=vec4(0.,0.,0.,1e4); bool first=true;
  for(int step=0; step<14; step++){
    Hit h=follow(ro,rd,2000.,false); float far=h.id<0?2000.:h.t;
    if(clear){ sum+=left*min(glowing(ro,rd,far),vec3(40.)); }
    float fog=h.id<0?0.:hazy(ro,rd,far); sum+=left*fog*(uFog>0.?foggy(vec3(rd.x,max(rd.y,0.),rd.z)):air(vec3(rd.x,max(rd.y,.012),rd.z)))*(clear?1.:uSkyLight); left*=1.-fog;
    if(h.id<0){ sum+=left*heaven(rd,clear)*(clear?1.:uSkyLight); break; }
    vec4 a=at(uShapes,h.id*3), b=at(uShapes,h.id*3+1), c=at(uShapes,h.id*3+2); int kind=int(a.w), piece=int(b.w);
    vec4 n0=at(uSkins,h.id*3), n1=at(uSkins,h.id*3+1), n2=at(uSkins,h.id*3+2); vec3 colour=vec3(n0.w,n1.w,n2.w), p=ro+rd*far;
    vec3 g=normalize(cross(b.xyz,c.xyz)), n=normalize(n0.xyz*(1.-h.uv.x-h.uv.y)+n1.xyz*h.uv.x+n2.xyz*h.uv.y); if(dot(g,rd)>0.) g=-g; if(dot(n,g)<0.) n=-n;
    if(kind==${MADE_OF.glow}){ sum+=left*(clear?colour:min(colour,vec3(3.))); break; }
    // Frosted glass around something hot: white in the middle, amber where you look along the glass
    if(kind==${MADE_OF.bulb}){ if(lamps) sum+=left*colour*mix(vec3(.060,.030,.010),vec3(1.),pow(smoothstep(.45,1.,abs(dot(n,rd))),2.)); break; }
    vec3 v=-rd;
    vec4 o0=at(uFrames,piece*4), o1=at(uFrames,piece*4+1), o2=at(uFrames,piece*4+2), o3=at(uFrames,piece*4+3); float own=o3.x; vec3 Q=vec3(dot(o0,vec4(p,1.)),dot(o1,vec4(p,1.)),dot(o2,vec4(p,1.)));
    if(kind==${MADE_OF.ink}){
      // A mark pressed on through a stencil: where there is no ink, or it has worn off, the eye goes on to the wood
      vec2 q=Q.xy/.42+.5; float there=texture(uMarks,vec2((q.x+o3.y)/${MOST_MARKS}.,q.y)).r*smoothstep(.72,.46,fbm2(Q.xy*34.+own*9.)*.75+vn(Q.xy*vec2(40.,420.))*.28);
      if(rnd()>there*.93){ ro=p+rd*.0004; continue; }
    }
    if(kind==${MADE_OF.glass}){
      // Old glass with rain on it. Drops bend what is behind them, and hold a little light.
      vec3 bend=vec3(0.); bool dry=o3.y>.5; for(int k=0;k<3&&!dry;k++){ float fine=k==0?16.:k==1?37.:80.; vec2 q=(Q.xy+Q.z*.7)*fine, id=floor(q); float r=h21(id+float(k)*9.); vec2 o=q-id-.5-.5*(vec2(h21(id+1.7),h21(id+5.3))-.5); o.y*=.8; float size=.10+.24*fract(r*13.); if(r>.52){ float in1=1.-dot(o,o)/(size*size); if(in1>0.) bend=vec3(o/size,sqrt(in1)); } }
      if(bend.z>0.){ vec3 tx=normalize(cross(g,vec3(0.,1.,.001))), ty=cross(tx,g); n=normalize(g*(.35+bend.z)+tx*bend.x+ty*bend.y); rd=normalize(rd-n*.42*(1.-bend.z)*1.6); left*=.86; }
      float f=.045+.955*pow(1.-abs(dot(v,n)),5.); if(rnd()<f){ rd=reflect(-v,n); ro=p+g*.002; } else { ro=p-g*.002; left*=vec3(.93,.97,.95); }
      if(++bounce>6) break; continue;
    }
    vec3 f0=vec3(.04), skin; float r, dull=1.;
    if(kind==${MADE_OF.water}){
      float e=.012+far*.0011, calm=1./(1.+far*.012); vec2 q=p.xz*3.1; float w=ripple(q), wx=ripple(q+vec2(e*3.1,0.)), wz=ripple(q+vec2(0.,e*3.1));
      n=normalize(n+vec3((w-wx)/e,0.,(w-wz)/e)*.045*calm); if(dot(n,v)<.02) n=normalize(n+v*(.03-dot(n,v)));
      float off=length(p.xz)-edgeAt(p.xz), br=fbm2(p.xz*.55), fi=fbm2(p.xz*2.1), foam=max(smoothstep(8.5,.4,off+br*5.-2.2)*smoothstep(.30,.60,fi+br*.3),.85*smoothstep(1.6,.1,off+br*1.6-.5));
      r=.07+.0009*min(far,200.); f0=vec3(.022); skin=mix(vec3(.004,.012,.017),vec3(.55,.60,.64),foam); dull=1.;
      if(foam>.3) r=.8;
      if(first){ oSkin=vec4(.05,.06,.08,1.); oShape=vec4(n,far); first=false; }
      sum+=left*vec3(.0016,.0060,.0088)*(1.-foam);
      sum+=left*min(direct(p,vec3(0.,1.,0.),v,n,skin,f0,r,dull,true),vec3(9.));
      float f=.022+.978*pow(1.-max(dot(n,v),0.),5.); if(foam>.3){ left*=skin; rd=about(n,vec3(0.,0.,1.)); break; }
      left*=f; rd=reflect(rd,n); rd.y=abs(rd.y)+.001; rd=normalize(rd); ro=p+vec3(0.,.004,0.); clear=bounce<2;
      // The lamps themselves are already counted
      lamps=false; if(++bounce>3) break; continue;
    }
    if(bounce==0){
      // Bumps: ask the look a little to the side, twice
      vec3 tx=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))), ty=cross(n,tx); float e=max(.0006,far*.0006); vec3 qx=vec3(dot(o0.xyz,tx),dot(o1.xyz,tx),dot(o2.xyz,tx))*e, qy=vec3(dot(o0.xyz,ty),dot(o1.xyz,ty),dot(o2.xyz,ty))*e;
      look(kind,p+tx*e,n,Q+qx,own,colour); float hx=bumpH; look(kind,p+ty*e,n,Q+qy,own,colour); float hy=bumpH; look(kind,p,n,Q,own,colour);
      // Water lies flat over the bumps below it
      vec3 bent=normalize(n-clamp(vec3(tx*(hx-bumpH)/e+ty*(hy-bumpH)/e),-1.2,1.2)*(1.-.94*smoothstep(.5,.95,wetness))); if(dot(bent,v)>.02&&dot(bent,g)>.02) n=bent;
    } else look(kind,p,n,Q,own,colour);
    skin=max(diffuseColor.rgb,0.); r=clamp(rough,.05,1.);
    skin*=mix(1.,.42,wetness); r=mix(r,.07,smoothstep(.2,.95,wetness)); f0=mix(vec3(.04),skin,metal); dull=1.-metal; if(wetness>.5) f0=max(f0,vec3(.03));
    if(first){ oSkin=vec4(mix(skin,f0,metal)+.02,1.); oShape=vec4(n,far); first=false; }
    vec3 near=direct(p,g,v,n,skin,f0,r,dull,bounce==0); sum+=left*min(near,vec3(bounce==0?14.:2.5));
    if(++bounce>3) break;
    // Where the ray goes next: off the shine, or anywhere off the dull base
    vec3 fr=f0+(1.-f0)*pow(1.-max(dot(n,v),0.),5.)*(1.-r*.7); float shine=clamp(max(fr.r,max(fr.g,fr.b)),.06,metal>.5?.97:.75);
    if(rnd()<shine){ float aa=r*r, u=rnd(), ph=6.2831853*rnd(), ct=sqrt((1.-u)/(1.+(aa*aa-1.)*u)), st=sqrt(1.-ct*ct); vec3 m=about(n,vec3(cos(ph)*st,sin(ph)*st,ct)); rd=reflect(rd,m); if(dot(rd,g)<=0.) break; left*=fr/shine; clear=lamps=false; }
    else { float u=rnd(), ph=6.2831853*rnd(), s=sqrt(u); rd=about(n,vec3(cos(ph)*s,sin(ph)*s,sqrt(1.-u))); if(dot(rd,g)<=0.) break; left*=skin*dull*(1.-fr)/(1.-shine); clear=lamps=false; }
    ro=p+g*.003;
  }
  return sum;
}
void main(){
  seed=uvec4(uvec2(gl_FragCoord.xy),uint(uRound),77u); rnd(); rnd();
  // The dots of all rounds lie evenly in the pixel, and differently in every pixel
  uvec4 keep=seed; seed=uvec4(uvec2(gl_FragCoord.xy),5u,9u); rnd(); vec2 j=fract(vec2(rnd(),rnd())+float(uRound)*vec2(.7548776662,.5698402910)); seed=keep;
  vec2 tent=vec2(j.x<.5?sqrt(2.*j.x)-1.:1.-sqrt(2.-2.*j.x),j.y<.5?sqrt(2.*j.y)-1.:1.-sqrt(2.-2.*j.y));
  vec2 f=((gl_FragCoord.xy+tent*.85)/uSize*2.-1.+uShift*2.)*vec2(uSize.x/uSize.y,1.)*uLens;
  vec3 d=uTurn*normalize(vec3(f,-1.)); float ph=6.2831853*rnd(), ra=sqrt(rnd())*uOpen; vec3 off=uTurn*vec3(cos(ph)*ra,sin(ph)*ra,0.), aim=uEye+d*uFocus/-normalize(vec3(f,-1.)).z;
  vec3 c=path(uEye+off,normalize(aim-uEye-off)); if(any(isnan(c))||any(isinf(c))) c=vec3(0.);
  // A very bright dot that only one ray in thousands finds would stay as a speck
  float m=max(c.r,max(c.g,c.b)); if(m>60.) c*=60./m;
  oLight=vec4(c,1.);
}`;

export const FRAGMENT = `${READ}${COMMON}${LOOKS}${HIT}${AIR}${LIGHT}`;
