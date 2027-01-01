/**
 * On board a project's ship, at human size. The hull, the tower, the island and the other ships are the live world's
 * own. What a visitor would stand next to is made here: deck boards with nails, ropes, lamps, crates, the wheelhouse.
 * All places on the ship are in its own measure: z runs from the stern (-5.6) to the bow (6.2), x to its port side.
 */
import { BufferAttribute, BufferGeometry, Group, Matrix4, Texture } from "three";
import { WIDE } from "@/components/harbour/harbour";
import { shipyard } from "@/components/harbour/ship";
import { shared } from "@/components/lighthouse/world/glsl";
import { LAMP_Y, buildIsland } from "@/components/lighthouse/world/island";
import { CLOSE_BY } from "@/components/lighthouse/world/grass";
import { inHarbour } from "@/components/lighthouse/world/places";
import { ball, sea } from "./shapes.mjs";
import { cargo, ropes } from "./ship/cargo.mjs";
import { deck, mast, side } from "./ship/deck.mjs";
import { lanterns, overDeck, strings } from "./ship/lights.mjs";
import { V, WARM, atOnce, toolbox } from "./ship/tools.mjs";
import { table, wheelhouse } from "./ship/wheelhouse.mjs";

/** What the live ship already knows about its own shape: half its width, and the height of its side, along the ship */
function measure(body) {
  const p = body.geometry.getAttribute("position"),
    ribs = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = Math.round(((p.getZ(i) + 5.6) / 11.8) * 44 * 100);
    if (key % 100) continue;
    const rib = ribs.get(key / 100);
    if (!rib || p.getY(i) > rib.y) ribs.set(key / 100, { x: Math.abs(p.getX(i)), y: p.getY(i) });
  }
  const read = (k) => (z) => {
    const f = Math.min(43.999, Math.max(0, ((z + 5.6) / 11.8) * 44)),
      i = Math.floor(f),
      a = ribs.get(i),
      b = ribs.get(i + 1);
    return a[k] + (b[k] - a[k]) * (f - i);
  };
  return { beam: read("x"), edge: read("y") };
}

/** One ship of the harbour, as the visitor sees it from its deck. `ship` says which, where it lies and what it carries, `turned` how far its stern points away from the lighthouse. */
export async function aboard(all, { ship, turned, eye, look }) {
  const u = shared();
  u.uLamp.value.set(0, LAMP_Y, 0);
  const lamps = [],
    island = await buildIsland(u, atOnce),
    build = await shipyard(u, new Texture(), atOnce);
  island.seenFrom(0, false);
  // All of the grass, but not the tufts in front of the opening camera: they come first in the list, and their rocks are not here
  all.addObject(island.group, { from: { grass: CLOSE_BY } });

  // The whole fleet at its berths, as on the home page
  const berths = ship.fleet.map((paint, i) => ({
      paint,
      x: (ship.moved?.[i] ?? WIDE[i])[0],
      z: (ship.moved?.[i] ?? WIDE[i])[1],
    })),
    mine = berths[ship.berth],
    frame = new Group(),
    rest = (x) => Math.PI + (x > 2 ? 0.62 : x < -2 ? -0.62 : 0.5);
  inHarbour(mine.x, 0, mine.z, frame.position);
  frame.rotation.y = Math.atan2(frame.position.x, frame.position.z) + turned;
  frame.rotation.z = 0.018;
  frame.updateMatrixWorld(true);
  const world = frame.matrixWorld.clone();
  for (const other of berths) {
    if (other === mine || Number.isNaN(other.x)) continue;
    const { group, rock } = build(other.paint);
    inHarbour(other.x, 0, other.z, group.position);
    group.rotation.y = rest(other.x);
    rock.rotation.z = Math.sin(other.x) * 0.03;
    all.addObject(group);
    for (const [x, y, z, power] of [
      [0, 2.7, -1.9, 9],
      [0, 6.36, -1.75, 5],
    ]) {
      const p = V(x, y, z).applyMatrix4(group.matrixWorld);
      lamps.push({ p, r: 0.12, light: WARM.map((c) => c * power) });
      all.add(ball(0.09, 10), "bulb", { matrix: new Matrix4().setPosition(p), colour: WARM.map((c) => c * 45) });
    }
  }

  const own = build(ship.paint),
    [body, gear] = own.rock.children,
    { beam, edge } = measure(body);
  frame.add(own.group);
  frame.updateMatrixWorld(true);
  // The hull is the live one. Of what stands on deck, the near parts are made again below with more care.
  all.add(body.geometry, "worn", { matrix: body.matrixWorld });
  const gp = gear.geometry.getAttribute("position"),
    gn = gear.geometry.getAttribute("normal"),
    gc = gear.geometry.getAttribute("color"),
    far = { p: [], n: [], c: [] };
  for (let t = 0; t < gp.count; t += 3) {
    const y = (gp.getY(t) + gp.getY(t + 1) + gp.getY(t + 2)) / 3,
      z = (gp.getZ(t) + gp.getZ(t + 1) + gp.getZ(t + 2)) / 3,
      x = (gp.getX(t) + gp.getX(t + 1) + gp.getX(t + 2)) / 3,
      outside = Math.abs(x) > beam(Math.max(-5.6, Math.min(6.2, z))) + 0.01 && y < edge(z) - 0.1;
    if (!outside && !(y > 3.45 && z < -2.9 && Math.hypot(x, z + 1.75) > 0.5)) continue;
    for (let k = 0; k < 3; k++)
      for (const [list, from] of [
        [far.p, gp],
        [far.n, gn],
        [far.c, gc],
      ])
        list.push(from.getX(t + k), from.getY(t + k), from.getZ(t + k));
  }
  const kept = new BufferGeometry();
  for (const [name, list] of [
    ["position", far.p],
    ["normal", far.n],
    ["color", far.c],
  ])
    kept.setAttribute(name, new BufferAttribute(new Float32Array(list), 3));
  all.add(kept, "worn", { matrix: gear.matrixWorld });

  const tools = toolbox(all, ship, world, { beam, edge, lamps });
  deck(tools);
  side(tools);
  wheelhouse(tools);
  if (ship.room) table(tools);
  mast(tools);
  const stand = cargo(tools);
  ropes(tools);
  lanterns(tools, stand);
  strings(tools);
  overDeck(tools);

  const from = tools.place(V(...eye)),
    to = tools.place(V(...look));
  all.add(sea(from, { calm: 0.8 }), "water");
  return { eye: from, to, lamps, shore: island.shore, lamp: u.uLamp.value, frame };
}
