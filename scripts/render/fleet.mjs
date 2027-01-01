/** The ships of the harbour seen from somewhere else: the live world's own, at their berths, with the light of their windows and masts. */
import { Matrix4 } from "three";
import { inHarbour } from "@/components/lighthouse/world/places";
import { ball } from "./shapes.mjs";
import { V, WARM } from "./ship/tools.mjs";

/** How a ship lies at its berth, as on the home page */
const rest = (x) => Math.PI + (x > 2 ? 0.62 : x < -2 ? -0.62 : 0.5);

export function fleet(all, build, berths, lamps) {
  for (const { paint, x, z } of berths) {
    if (Number.isNaN(x)) continue;
    const { group, rock } = build(paint);
    inHarbour(x, 0, z, group.position);
    group.rotation.y = rest(x);
    rock.rotation.z = Math.sin(x) * 0.03;
    all.addObject(group);
    for (const [px, py, pz, power] of [
      [0, 2.7, -1.9, 9],
      [0, 6.36, -1.75, 5],
    ]) {
      const p = V(px, py, pz).applyMatrix4(group.matrixWorld);
      lamps.push({ p, r: 0.12, light: WARM.map((c) => c * power) });
      all.add(ball(0.09, 10), "bulb", { matrix: new Matrix4().setPosition(p), colour: WARM.map((c) => c * 45) });
    }
  }
}
