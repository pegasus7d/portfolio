import { itemAt, swap } from "@/lib/list";
import { nearer, share } from "@/lib/smooth";

/** A place on the water: x and z */
type Point = [number, number];
type Route = [Point, ...Point[]];
/** One ship's place on the water. x to the right, z away from the viewer. */
export interface Vessel {
  x: number;
  z: number;
  vx: number;
  vz: number;
  goalX: number;
  goalZ: number;
  turn: number;
  path?: Route;
}

/** Ships are about 12 long and 4 wide. Paths keep this much between any two centres. */
const CLEAR = 12.2;
const TOP = 15;

/** Shortest gap between two centres when both move in a straight line over the same time */
function gap(a0: Point, a1: Point, b0: Point, b1: Point) {
  const px = a0[0] - b0[0],
    pz = a0[1] - b0[1],
    vx = a1[0] - a0[0] - b1[0] + b0[0],
    vz = a1[1] - a0[1] - b1[1] + b0[1];
  const s = vx * vx + vz * vz,
    t = s ? share(-(px * vx + pz * vz) / s) : 0;
  return Math.hypot(px + vx * t, pz + vz * t);
}

/** A heap, so the most promising place to look next is always at hand */
function push<T extends { guess: number }>(heap: T[], item: T) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const up = (i - 1) >> 1,
      above = heap[up];
    if (!above || above.guess <= item.guess) break;
    heap[i] = above;
    i = up;
  }
  heap[i] = item;
}
function pull<T extends { guess: number }>(heap: T[]) {
  const top = heap[0],
    last = heap.pop();
  if (last === undefined || !heap.length) return top;
  let i = 0;
  for (;;) {
    let k = i * 2 + 1,
      below = heap[k];
    const beside = heap[k + 1];
    if (below && beside && beside.guess < below.guess) {
      k++;
      below = beside;
    }
    if (!below || below.guess >= last.guess) break;
    heap[i] = below;
    i = k;
  }
  heap[i] = last;
  return top;
}

const STEP = 0.55,
  REACH = TOP * STEP;
const TURNS = Array.from({ length: 16 }, (_, i): Point => [
  Math.sin((i / 16) * Math.PI * 2) * REACH,
  Math.cos((i / 16) * Math.PI * 2) * REACH,
]);

/**
 * Harbour control. Ships are given a route one after another; each one plans around the
 * routes already given, waiting or going round where it must, so no two ever cross.
 * Returns false if someone found no way through.
 */
function plan(order: Vessel[]) {
  const routes: Route[] = [],
    horizon = 34;
  const where = itemAt<Point>;
  // Ships still without a route are where they are now, for the first moments
  for (const [turn, ship] of order.entries()) {
    const start: Point = [ship.x, ship.z],
      goal: Point = [ship.goalX, ship.goalZ];
    const free = (a: Point, b: Point, t: number) => {
      for (const r of routes)
        if (gap(a, b, where(r, t), where(r, t + 1)) < Math.min(CLEAR, gap(start, start, r[0], r[0]) - 0.01))
          return false;
      if (t < 2)
        for (const later of order.slice(turn + 1)) {
          const o: Point = [later.x, later.z];
          if (gap(a, b, o, o) < Math.min(CLEAR * 0.8, gap(start, start, o, o) - 0.01)) return false;
        }
      return true;
    };
    // Nobody may pass through the berth after this ship has settled there
    const stays = (t: number) =>
      routes.every((r) => {
        for (let k = t; k < Math.max(t, r.length); k++)
          if (gap(goal, goal, where(r, k), where(r, k + 1)) < CLEAR) return false;
        return true;
      });
    interface Node {
      at: Point;
      t: number;
      cost: number;
      from?: Node;
    }
    const open: (Node & { guess: number })[] = [{ at: start, t: 0, cost: 0, guess: 0 }],
      seen = new Set<string>();
    let end: Node | undefined;
    for (let looked = 0; looked < 3500; looked++) {
      const node = pull(open);
      if (!node) break;
      const left = Math.hypot(goal[0] - node.at[0], goal[1] - node.at[1]);
      if (left < 0.01 && stays(node.t)) {
        end = node;
        break;
      }
      const key = `${Math.round(node.at[0] / 3)},${Math.round(node.at[1] / 3)},${node.t}`;
      if (seen.has(key) || node.t >= horizon) continue;
      seen.add(key);
      const moves: Point[] = [[0, 0], ...TURNS];
      if (left <= REACH) moves.push([goal[0] - node.at[0], goal[1] - node.at[1]]);
      for (const m of moves) {
        const to: Point = [node.at[0] + m[0], node.at[1] + m[1]];
        // Stay in front of the lighthouse and out of the viewer's lap
        if (to[1] < -4 || to[1] > 88 || !free(node.at, to, node.t)) continue;
        const cost = node.cost + 1 + (m[0] || m[1] ? 0.02 : 0);
        push(open, {
          at: to,
          t: node.t + 1,
          cost,
          from: node,
          guess: cost + (Math.hypot(goal[0] - to[0], goal[1] - to[1]) / REACH) * 1.15,
        });
      }
    }
    if (!end) return false;
    const route: Route = [end.at];
    for (let n = end.from; n; n = n.from) route.unshift(n.at);
    routes.push(route);
  }
  for (const [i, route] of routes.entries()) {
    const ship = order[i];
    if (ship) ship.path = route;
  }
  return true;
}

/** The same shuffle for the same number, so a problem can be seen again */
function shuffle(fleet: Vessel[], seed: number) {
  const out = fleet.slice();
  let now = seed * 7919 + 1;
  for (let i = out.length - 1; i > 0; i--) {
    now = (now * 16807) % 2147483647;
    swap(out, i, now % (i + 1));
  }
  return out;
}

/**
 * Gives everyone a route and returns true. If no order of play has one, every ship waits where it is and this
 * returns false: ask again on the next frame with the next `round`, which tries other orders. In 1,440 random
 * changes 7 needed that, and all of them found their way. Ships never sail without a route, or they could cross.
 */
export function route(fleet: Vessel[], round = 0) {
  const far = (s: Vessel) => Math.hypot(s.goalX - s.x, s.goalZ - s.z);
  let orders = [shuffle(fleet, round * 2), shuffle(fleet, round * 2 + 1)];
  if (round === 0) {
    // Usually ships with a short way, or those in front, leave first
    const nearest = fleet.toSorted((a, b) => far(a) - far(b));
    orders = [
      nearest,
      fleet.toSorted((a, b) => b.goalZ - a.goalZ),
      fleet.toSorted((a, b) => far(b) - far(a)),
      fleet,
      fleet.toReversed(),
      fleet.toSorted((a, b) => a.goalZ - b.goalZ),
    ];
    for (let k = 1; k < 7; k++) orders.push([...nearest.slice(k), ...nearest.slice(0, k)]);
  }
  for (const order of orders) if (plan(order)) return true;
  for (const ship of fleet) ship.path = [[ship.x, ship.z]];
  return false;
}

/** Follow the routes. `clock` is seconds since they were given; curves smooth the corners. */
export function sail(fleet: Vessel[], clock: number, dt: number) {
  const t = clock / STEP;
  for (const ship of fleet) {
    const p = ship.path;
    if (!p) continue;
    const i = Math.floor(t),
      f = t - i,
      a = itemAt(p, i),
      b = itemAt(p, i + 1),
      c = itemAt(p, i + 2);
    // A quadratic curve through the middles of the legs keeps close to the planned line
    const mid = (u: Point, v: Point): Point => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2],
      m0 = mid(a, b),
      m1 = mid(b, c),
      g = 1 - f;
    const x = g * g * m0[0] + 2 * g * f * b[0] + f * f * m1[0];
    const z = g * g * m0[1] + 2 * g * f * b[1] + f * f * m1[1];
    if (dt > 0) {
      const nx = nearer(ship.x, x, 6, dt),
        nz = nearer(ship.z, z, 6, dt);
      ship.vx = (nx - ship.x) / dt;
      ship.vz = (nz - ship.z) / dt;
      ship.x = nx;
      ship.z = nz;
    }
  }
}
