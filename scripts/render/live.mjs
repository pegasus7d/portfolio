/**
 * The live 3D of the home page, from the same place as a picture, to compare the two. Its own shapes, materials, sea and
 * renderer, with the lights it has in harbour (see "docked" in components/lighthouse/world/world.ts).
 */
import {
  ACESFilmicToneMapping,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { WIDE } from "@/components/harbour/harbour";
import { crateShape, shipyard } from "@/components/harbour/ship";
import { aim, buildBeams, buildGlare, buildSea, buildSky } from "@/components/lighthouse/world/scenery";
import { shared } from "@/components/lighthouse/world/glsl";
import { LAMP_Y, buildIsland } from "@/components/lighthouse/world/island";
import { inHarbour } from "@/components/lighthouse/world/places";
import { atOnce } from "./ship/tools.mjs";

export async function live(place, { eye, to, frame }, wide, high) {
  const canvas = document.createElement("canvas"),
    renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }),
    scene = new Scene(),
    u = shared();
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setSize(wide, high, false);
  u.uLamp.value.set(0, LAMP_Y, 0);
  u.uTime.value = 40;
  u.uPool.value = 0.15;
  u.uSun.value.set(-0.5, 0.55, -0.6).normalize();
  u.uBeamA.value.set(...place.beam).normalize();
  u.uBeamB.value.copy(u.uBeamA.value).negate().setY(u.uBeamA.value.y);
  const { group, shore, seenFrom } = await buildIsland(u, atOnce),
    { group: lamp, beams } = buildBeams(u),
    { glare, map } = buildGlare(),
    soft = { ...u, uWarm: { value: u.uWarm.value.clone().multiplyScalar(0.16) } },
    build = await shipyard(soft, map, atOnce),
    sea = buildSea(u, shore);
  seenFrom(150, false);
  lamp.position.copy(u.uLamp.value);
  glare.position.copy(u.uLamp.value);
  for (const { beam, way } of beams) aim(beam, way);
  glare.scale.setScalar(8);
  sea.position.set(eye.x, 0, eye.z);
  scene.add(buildSky(u), sea, group, lamp, glare);
  const pine = new MeshStandardMaterial({ color: 0xc98f4e, roughness: 0.9 });
  place.ship.fleet.forEach((paint, i) => {
    const ship = build(paint),
      [x, z] = WIDE[i],
      mine = i === place.ship.berth;
    if (mine) {
      ship.group.position.copy(frame.position);
      ship.group.rotation.copy(frame.rotation);
    } else {
      inHarbour(x, 0, z, ship.group.position);
      ship.group.rotation.y = Math.PI + (x > 2 ? 0.62 : x < -2 ? -0.62 : 0.5);
    }
    for (let k = 0; k < 4; k++) {
      const crate = new Mesh(crateShape(), pine);
      crate.position.set(k % 2 ? 0.78 : -0.78, 1.94, 2.5 - Math.floor(k / 2) * 1.58);
      crate.castShadow = crate.receiveShadow = true;
      ship.rock.add(crate);
    }
    scene.add(ship.group);
  });
  const sun = new DirectionalLight(0xffffff, 2.8);
  sun.color.setRGB(0.84, 0.82, 0.86);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 10, far: 260 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.12;
  inHarbour(0, 0, 14, sun.target.position);
  sun.position.copy(u.uSun.value).multiplyScalar(120).add(sun.target.position);
  const fill = new HemisphereLight(0xffffff, 0x000000, 0.9);
  fill.color.setRGB(0.3, 0.44, 0.7);
  fill.groundColor.setRGB(0.05, 0.06, 0.08);
  scene.add(sun, sun.target, fill);
  const camera = new PerspectiveCamera(place.lens, wide / high, 0.1, 3000);
  camera.position.copy(eye);
  camera.up = new Vector3(0, 1, 0);
  camera.lookAt(to);
  renderer.render(scene, camera);
  return canvas.toDataURL("image/png");
}
