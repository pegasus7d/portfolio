/** In the keeper's room of the lighthouse, deep in the night. Places are measured from the middle of its floor, with the window straight ahead (-z). */
import { Group, Texture } from "three";
import { WIDE } from "@/components/harbour/harbour";
import { shipyard } from "@/components/harbour/ship";
import { shared } from "@/components/lighthouse/world/glsl";
import { LAMP_Y, buildIsland } from "@/components/lighthouse/world/island";
import { fleet } from "./fleet.mjs";
import { TOP, desk, inkwell, mug, oilLamp, olderLogs } from "./keeper/desk.mjs";
import { logbook } from "./keeper/logbook.mjs";
import { room } from "./keeper/room.mjs";
import { clock, shelf } from "./keeper/wall.mjs";
import { sea } from "./shapes.mjs";
import { V, atOnce, toolbox } from "./ship/tools.mjs";

/** How high the floor of the room is, and which way its window looks: to the middle of the harbour */
const FLOOR = 24,
  NORTH = Math.atan2(50, 150);

export async function indoors(all, { lamp, eye, look }) {
  const u = shared();
  u.uLamp.value.set(0, LAMP_Y, 0);
  const lamps = [],
    { shore } = await buildIsland(u, atOnce),
    build = await shipyard(u, new Texture(), atOnce),
    frame = new Group();
  fleet(
    all,
    build,
    WIDE.map(([x, z], paint) => ({ paint, x, z })),
    lamps,
  );
  frame.position.set(0, FLOOR, 0);
  frame.rotation.y = NORTH;
  frame.updateMatrixWorld(true);
  const nothing = () => 0,
    tools = toolbox(all, {}, frame.matrixWorld.clone(), { beam: nothing, edge: nothing, lamps });
  room(tools);
  desk(tools);
  oilLamp(tools.stand(0.62, TOP, -1.34, 0.5, 1.3), tools, lamp);
  logbook(tools.stand(0.06, TOP, -1.28, 0.07, 1.3), tools);
  inkwell(tools.stand(0.34, TOP, -1.58, 0, 1.1), tools);
  clock(tools, 0.41, 1.72);
  shelf(tools, 0.84, 1.36);
  mug(tools.stand(-0.62, TOP, -1.3, 2.4), tools);
  olderLogs(tools.stand(-0.66, TOP, -1.62, 0.18), tools);

  const from = tools.place(V(...eye));
  all.add(sea(from, { calm: 1 }), "water");
  return { eye: from, to: tools.place(V(...look)), lamps, shore, lamp: u.uLamp.value, frame };
}
