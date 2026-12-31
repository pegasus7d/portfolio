import { Mesh, Sprite, type Object3D } from "three";

/** Give everything a scene holds back to the graphics chip */
export function clear(scene: Object3D) {
  scene.traverse((o) => {
    if (!(o instanceof Mesh) && !(o instanceof Sprite)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat()) m.dispose();
  });
}
