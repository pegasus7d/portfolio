import { Light, Mesh, ShaderMaterial, Sprite, Texture } from "three";
import type { Material, Object3D } from "three";

/** A material does not give back its pictures by itself, neither its own nor those in its uniforms */
function empty(material: Material) {
  const held: unknown[] = Object.values(material);
  if (material instanceof ShaderMaterial) held.push(...Object.values(material.uniforms).map((u) => u.value as unknown));
  for (const thing of held) if (thing instanceof Texture) thing.dispose();
  material.dispose();
}

/** Give everything a scene holds back to the graphics chip: shapes, materials, pictures and shadows */
export function clear(scene: Object3D) {
  scene.traverse((o) => {
    if (o instanceof Light) o.dispose();
    if (!(o instanceof Mesh) && !(o instanceof Sprite)) return;
    const { geometry, material } = o as Mesh | Sprite;
    geometry.dispose();
    for (const m of [material].flat()) empty(m);
  });
}
