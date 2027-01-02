import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import type { Texture } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FACTS } from "@/lib/facts";
import { itemAt } from "@/lib/list";
import { nearer, smooth } from "@/lib/smooth";
import type { Shared } from "@/components/lighthouse/world/glsl";
import { halo } from "@/components/lighthouse/world/life";
import { PLAIN, surface } from "@/components/lighthouse/world/materials";
import { random } from "@/components/lighthouse/world/noise";
import { COAT, paint } from "@/components/lighthouse/world/paints";
import { CHART_POINTS, COURSES, FAR, FLAME, pairAt, shownAt } from "./marks";
import { breath } from "./pilot";

const { degToRad, lerp } = MathUtils;
const OUTPUT = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";
const rough = `float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }`;
/** Round and soft, with a pale heart */
const DOT = `float d=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,d); a=a*a*.55+smoothstep(.16,.04,d);`;

/** A small light on a rock: a stone post, and on it a lantern with four rods and a red cap. It stands where a pair needs it. */
function buildNearLight(u: Shared, glow: Texture) {
  const tall = FLAME - 1.3,
    light = new Group(),
    body = new Mesh(
      mergeGeometries([
        paint(new CylinderGeometry(0.42, 0.7, tall, 14).translate(0, tall / 2 + 0.7, 0), COAT.cream),
        paint(new CylinderGeometry(0.82, 0.5, 0.3, 14).translate(0, tall + 0.8, 0), COAT.dark),
        ...[0, 1, 2, 3].map((i) =>
          paint(
            new CylinderGeometry(0.05, 0.05, 1.3, 5).translate(0.6, tall + 1.55, 0).rotateY(0.6 + (i * Math.PI) / 2),
            COAT.dark,
          ),
        ),
        paint(new CylinderGeometry(0.08, 0.92, 0.62, 14).translate(0, tall + 2.45, 0), COAT.red),
        paint(new IcosahedronGeometry(2.6, 1).scale(1.25, 0.42, 1.1), 0x2a3138),
      ]),
      surface(u, "plain", { vertexColors: true, roughness: 0.9 }, PLAIN),
    ),
    flame = new Mesh(new SphereGeometry(0.4, 14, 10), new MeshBasicMaterial({ color: 0xffedc8 })),
    shine = halo(glow, 11, 1.9);
  flame.position.y = shine.position.y = FLAME + 0.2;
  light.add(body, flame, shine);
  return { light, flame, shine };
}

/** A cord of light hangs between the lamp and the near light. From the safe course it is a straight line by itself: that is geometry. */
function buildCord(lampHigh: number) {
  const high = new Vector3(0, lampHigh, 0),
    low = new Vector3(0, FLAME, FAR),
    hang = Array.from({ length: 14 }, (_, i) => {
      const v = high.clone().lerp(low, i / 13);
      v.y -= Math.sin((Math.PI * i) / 13) * high.distanceTo(low) * 0.045;
      return v;
    });
  return new TubeGeometry(new CatmullRomCurve3(hang), 28, 0.085, 5);
}

/** What each pair brings when it stands in line: a lane of light on the water, a lamp along the shore for each integration, a spark for each commit */
export function buildLeadingLights(u: Shared, glow: Texture, shore: Float32Array, lampHigh: number) {
  const group = new Group(),
    pair = new Group(),
    { light, flame, shine } = buildNearLight(u, glow),
    /** How far each pair is lit, 0 to 1 */
    lit = COURSES.map(() => ({ value: 0 }));
  const cordPaint = new MeshBasicMaterial({
      color: u.uWarm.value.clone(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
    cord = new Mesh(buildCord(lampHigh), cordPaint);
  cord.renderOrder = 6;
  const seen = { value: 0 },
    lane = new Mesh(
      new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5),
      new ShaderMaterial({
        uniforms: { uSeen: seen, uTime: u.uTime },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        vertexShader: `varying vec2 vQ; varying vec3 vP; void main(){ vQ=vec2(position.x,position.z); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `uniform float uSeen,uTime; varying vec2 vQ; varying vec3 vP; ${rough}
          void main(){ float edge=smoothstep(.5,.12,abs(vQ.x)); float far=length(vP-cameraPosition);
            float g=n(vP.xz*vec2(1.1,.8)+vec2(uTime*.6,-uTime*.5))*.6+n(vP.xz*2.7+uTime*.9)*.4;
            float a=edge*(.16+1.05*smoothstep(.46,.78,g))*smoothstep(0.,.06,vQ.y)*smoothstep(1.,.7,vQ.y)*smoothstep(4.,22.,far);
            gl_FragColor=vec4(vec3(1.,.76,.42)*a*uSeen,1.); }`,
      }),
    );
  lane.renderOrder = 3;
  lane.scale.set(6.5, 1, 62);
  light.position.set(0, -0.2, FAR);
  lane.position.set(0, 0.35, FAR);
  pair.add(light, cord, lane);

  /** Where the water begins, in metres from the tower, for a direction around it */
  const edge = (bearing: number) => {
    const a = Math.atan2(Math.cos(bearing), Math.sin(bearing)) / (Math.PI * 2);
    return shore[Math.round((a + 1) * shore.length) % shore.length] ?? 0;
  };
  // The 28 lamps along the shore. The ones beside the safe course light up first, then to both sides
  const next = random(28),
    lamps = new BufferGeometry(),
    lampAt = new Float32Array(FACTS.integrations * 3),
    lampWhen = new Float32Array(FACTS.integrations);
  for (let i = 0; i < FACTS.integrations; i++) {
    const side = i / (FACTS.integrations - 1) - 0.5,
      bearing = degToRad(itemAt(COURSES, 1) + side * 118 + (next() - 0.5) * 2),
      r = edge(bearing) + 2.4;
    lampAt.set([Math.sin(bearing) * r, 1.9, Math.cos(bearing) * r], i * 3);
    lampWhen[i] = Math.abs(side) * 1.5;
  }
  lamps.setAttribute("position", new BufferAttribute(lampAt, 3));
  lamps.setAttribute("aWhen", new BufferAttribute(lampWhen, 1));
  const high = { value: 1 };
  const shoreLights = new Points(
    lamps,
    new ShaderMaterial({
      uniforms: { uSeen: lit[1] ?? seen, uHigh: high, uTime: u.uTime },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `attribute float aWhen; uniform float uSeen,uHigh; varying float vSeen;
        void main(){ vSeen=smoothstep(0.,.25,uSeen*1.0-aWhen); vec4 v=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*v; gl_PointSize=uHigh*projectionMatrix[1][1]*2.3/-v.z; }`,
      // Above, the lamp. Below it, its light on the water
      fragmentShader: `varying float vSeen; uniform float uTime;
        void main(){ vec2 q=gl_PointCoord-vec2(.5,.3); float d=length(q); float a=smoothstep(.3,0.,d); a=a*a*.7+smoothstep(.1,.03,d)*1.6;
          float down=q.y, road=smoothstep(.05,0.,abs(q.x))*smoothstep(.1,.2,down)*smoothstep(.55,.2,down)*(.7+.3*sin(down*60.-uTime*3.));
          gl_FragColor=vec4(vec3(1.,.74,.38)*(a*.62+road*.1)*vSeen,1.); ${OUTPUT} }`,
    }),
  );
  shoreLights.frustumCulled = false;
  shoreLights.renderOrder = 6;

  // The 719 sparks on the water of the third pair. Seen from above they lie down along the line of the sea chart
  const sparks = new BufferGeometry(),
    there = new Float32Array(FACTS.commits * 3),
    along = new Float32Array(FACTS.commits * 2),
    out = degToRad(itemAt(COURSES, 2));
  for (let i = 0; i < FACTS.commits; i++) {
    // All around the near side of the island, thick at the shore and along the safe course
    // Less far to the left, where the words of this result stand
    const turned = (next() + next() + next() - 1.5) * 1.1,
      around = out + (turned < -0.7 ? -turned : turned),
      far = edge(around) + 3 + next() ** 1.7 * 44 * Math.cos(around - out);
    there.set([Math.sin(around) * far, 0.5, Math.cos(around) * far], i * 3);
    along.set([i / (FACTS.commits - 1), next()], i * 2);
  }
  sparks.setAttribute("position", new BufferAttribute(there, 3));
  sparks.setAttribute("aAlong", new BufferAttribute(along, 2));
  const line = Array.from({ length: CHART_POINTS }, () => new Vector2()),
    lies = { value: 0 },
    left = { value: 1 };
  const sea = new Points(
    sparks,
    new ShaderMaterial({
      uniforms: {
        uSeen: lit[2] ?? seen,
        uHigh: high,
        uTime: u.uTime,
        uLine: { value: line },
        uLies: lies,
        uLeft: left,
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `attribute vec2 aAlong; uniform float uSeen,uHigh,uTime,uLies,uLeft; uniform vec2 uLine[${CHART_POINTS}]; varying float vSeen;
        void main(){ float t=aAlong.x*${CHART_POINTS - 1}.; int i=int(min(t,${CHART_POINTS - 2}.)); vec2 to=mix(uLine[i],uLine[i+1],t-float(i));
          // The ones close to the island set off first
          float go=smoothstep(0.,1.,clamp(uLies*1.5-aAlong.x*.5,0.,1.)); vec3 p=vec3(mix(position.xz,to,go),position.y).xzy;
          float near=length(position.xz)/120.; vSeen=smoothstep(0.,.3,uSeen*1.3-near)*uLeft*mix(.55+.45*sin(uTime*(1.+aAlong.y*2.)+aAlong.y*40.),.5,go);
          vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v;
          gl_PointSize=max(uHigh*projectionMatrix[1][1]*.5*(.7+aAlong.y*.7)/-v.z,uHigh*.0052); }`,
      fragmentShader: `varying float vSeen; void main(){ ${DOT} gl_FragColor=vec4(vec3(1.,.78,.44)*a*vSeen*1.5,1.); ${OUTPUT} }`,
    }),
  );
  sea.frustumCulled = false;
  sea.renderOrder = 6;
  group.add(pair, shoreLights, sea);

  const warm = new Color();
  const lights = {
    group,
    /** The line of the sea chart in metres from the island. Undefined while the map is not laid out yet. */
    chart: undefined as [x: number, z: number][] | undefined,
    /** Every frame, once the viewer stands. It answers how bright the lamp of the tower is: the two take turns. */
    move(
      at: number,
      scene: {
        met: boolean;
        room: boolean;
        seconds: number;
        step: number;
        calm: boolean;
        upright: boolean;
        high: number;
      },
    ) {
      const which = pairAt(at),
        shown = shownAt(at, scene.room);
      pair.rotation.y = degToRad(itemAt(COURSES, which));
      pair.visible = shown > 0.01;
      high.value = scene.high;
      // What has been lit stays lit until its pair is gone. The sparks go on, up to the map
      lit.forEach((one, i) => {
        const mine = i === which,
          goal = mine && (scene.met || at > i + 1) && (shown > 0.3 || i === 2) ? 1 : 0;
        one.value = scene.step ? nearer(one.value, goal, goal ? (i ? 2.2 : 9) : 3, scene.step) : goal;
      });
      const much = lit[which]?.value ?? 0,
        turn = scene.calm ? 1 : breath(scene.seconds),
        bright = lerp(lerp(0.5, 1.15, turn), 1.35, much);
      seen.value = (scene.met ? 1 : 0.4) * much * shown;
      shine.scale.setScalar(11 * bright * shown * (scene.upright ? 1.5 : 1));
      flame.material.color.copy(warm.setRGB(3, 2.5, 1.7)).multiplyScalar(bright);
      cordPaint.opacity = shown * lerp(0.3, 0.95, much);
      shoreLights.visible = (lit[1]?.value ?? 0) > 0.01;
      const gathers = smooth(3.3, 3.94, at);
      lies.value = lights.chart ? gathers : 0;
      left.value = 1 - smooth(3.95, 4, at);
      lights.chart?.forEach(([x, z], i) => line[i]?.set(x, z));
      sea.visible = (lit[2]?.value ?? 0) > 0.01 && left.value > 0.01;
      return lerp(1, lerp(lerp(1, 0.45, scene.calm ? 0 : turn), 1.15, much), shown);
    },
  };
  return lights;
}
