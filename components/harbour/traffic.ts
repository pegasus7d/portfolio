/** One ship's place on the water. x to the right, z away from the viewer. */
export interface Vessel { x: number; z: number; vx: number; vz: number; goalX: number; goalZ: number; turn: number; path?: [number, number][] }

/** Ships are about 12 long and 4 wide. Paths keep this much between any two centres. */
export const CLEAR = 12.2;
const TOP = 15;

/** Shortest gap between two centres when both move in a straight line over the same time */
function gap(a0: number[], a1: number[], b0: number[], b1: number[]) {
  const px = a0[0] - b0[0], pz = a0[1] - b0[1], vx = a1[0] - a0[0] - b1[0] + b0[0], vz = a1[1] - a0[1] - b1[1] + b0[1];
  const s = vx * vx + vz * vz, t = s ? Math.max(0, Math.min(1, -(px * vx + pz * vz) / s)) : 0;
  return Math.hypot(px + vx * t, pz + vz * t);
}

/** A heap, so the most promising place to look next is always at hand */
function push<T extends { guess: number }>(heap: T[], item: T) {
  let i = heap.push(item) - 1;
  while (i > 0) { const up = (i - 1) >> 1; if (heap[up].guess <= item.guess) break; heap[i] = heap[up]; i = up; }
  heap[i] = item;
}
function pull<T extends { guess: number }>(heap: T[]) {
  const top = heap[0], last = heap.pop();
  if (last === undefined || !heap.length) return top;
  let i = 0;
  for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1].guess < heap[k].guess) k++; if (heap[k].guess >= last.guess) break; heap[i] = heap[k]; i = k; }
  heap[i] = last;
  return top;
}

const STEP = 0.55, REACH = TOP * STEP;
const TURNS = Array.from({ length: 16 }, (_, i) => [Math.sin((i / 16) * Math.PI * 2) * REACH, Math.cos((i / 16) * Math.PI * 2) * REACH]);

/**
 * Harbour control. Ships are given a route one after another; each one plans around the
 * routes already given, waiting or going round where it must, so no two ever cross.
 * Returns false if someone found no way through.
 */
export function plan(fleet: Vessel[], order: number[]) {
  const routes: number[][][] = [], horizon = 34;
  const where = (r: number[][], t: number) => r[Math.min(t, r.length - 1)];
  // Ships still without a route are where they are now, for the first moments
  for (const [turn, index] of order.entries()) {
    const ship = fleet[index], start = [ship.x, ship.z], goal = [ship.goalX, ship.goalZ];
    const free = (a: number[], b: number[], t: number) => {
      for (const r of routes) if (gap(a, b, where(r, t), where(r, t + 1)) < Math.min(CLEAR, gap(start, start, r[0], r[0]) - 0.01)) return false;
      if (t < 2) for (const later of order.slice(turn + 1)) { const o = [fleet[later].x, fleet[later].z]; if (gap(a, b, o, o) < Math.min(CLEAR * 0.8, gap(start, start, o, o) - 0.01)) return false; }
      return true;
    };
    // Nobody may pass through the berth after this ship has settled there
    const stays = (t: number) => routes.every((r) => { for (let k = t; k < Math.max(t, r.length); k++) if (gap(goal, goal, where(r, k), where(r, k + 1)) < CLEAR) return false; return true; });
    interface Node { at: number[]; t: number; cost: number; from?: Node }
    const open: (Node & { guess: number })[] = [{ at: start, t: 0, cost: 0, guess: 0 }], seen = new Set<string>();
    let end: Node | undefined;
    for (let looked = 0; open.length && looked < 3500; looked++) {
      const node = pull(open);
      const left = Math.hypot(goal[0] - node.at[0], goal[1] - node.at[1]);
      if (left < 0.01 && stays(node.t)) { end = node; break; }
      const key = `${Math.round(node.at[0] / 3)},${Math.round(node.at[1] / 3)},${node.t}`;
      if (seen.has(key) || node.t >= horizon) continue;
      seen.add(key);
      const moves = [[0, 0], ...TURNS];
      if (left <= REACH) moves.push([goal[0] - node.at[0], goal[1] - node.at[1]]);
      for (const m of moves) {
        const to = [node.at[0] + m[0], node.at[1] + m[1]];
        // Stay in front of the lighthouse and out of the viewer's lap
        if (to[1] < -4 || to[1] > 88 || !free(node.at, to, node.t)) continue;
        const cost = node.cost + 1 + (m[0] || m[1] ? 0.02 : 0);
        push(open, { at: to, t: node.t + 1, cost, from: node, guess: cost + (Math.hypot(goal[0] - to[0], goal[1] - to[1]) / REACH) * 1.15 });
      }
    }
    if (!end) return false;
    const route: number[][] = [];
    for (let n: Node | undefined = end; n; n = n.from) route.unshift(n.at);
    routes.push(route);
  }
  order.forEach((index, i) => { fleet[index].path = routes[i] as [number, number][]; });
  return true;
}

/** The same shuffle for the same number, so a problem can be seen again */
function shuffle(ids: number[], seed: number) {
  const out = ids.slice();
  let now = seed * 7919 + 1;
  for (let i = out.length - 1; i > 0; i--) { now = (now * 16807) % 2147483647; const j = now % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/**
 * Gives everyone a route and returns true. If no order of play has one, every ship waits where it is and this
 * returns false: ask again on the next frame with the next `round`, which tries other orders. In 1,440 random
 * changes 7 needed that, and all of them found their way. Ships never sail without a route, or they could cross.
 */
export function route(fleet: Vessel[], round = 0) {
  const ids = fleet.map((_, i) => i), far = (i: number) => Math.hypot(fleet[i].goalX - fleet[i].x, fleet[i].goalZ - fleet[i].z);
  let orders = [shuffle(ids, round * 2), shuffle(ids, round * 2 + 1)];
  if (round === 0) {
    // Usually ships with a short way, or those in front, leave first
    orders = [ids.slice().sort((a, b) => far(a) - far(b)), ids.slice().sort((a, b) => fleet[b].goalZ - fleet[a].goalZ), ids.slice().sort((a, b) => far(b) - far(a)), ids, ids.slice().reverse(), ids.slice().sort((a, b) => fleet[a].goalZ - fleet[b].goalZ)];
    for (let k = 1; k < 7; k++) orders.push([...orders[0].slice(k), ...orders[0].slice(0, k)]);
  }
  for (const order of orders) if (plan(fleet, order)) return true;
  for (const ship of fleet) ship.path = [[ship.x, ship.z]];
  return false;
}

/** Follow the routes. `clock` is seconds since they were given; curves smooth the corners. */
export function sail(fleet: Vessel[], clock: number, dt: number) {
  const t = clock / STEP;
  for (const ship of fleet) {
    const p = ship.path;
    if (!p) continue;
    const at = (k: number) => p[Math.max(0, Math.min(p.length - 1, k))];
    const i = Math.floor(t), f = t - i, [a, b, c] = [at(i), at(i + 1), at(i + 2)];
    // A quadratic curve through the middles of the legs keeps close to the planned line
    const mid = (u: number[], v: number[]) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], m0 = mid(a, b), m1 = mid(b, c), g = 1 - f;
    const x = g * g * m0[0] + 2 * g * f * b[0] + f * f * m1[0];
    const z = g * g * m0[1] + 2 * g * f * b[1] + f * f * m1[1];
    if (dt > 0) { const k = 1 - Math.exp(-dt * 6), nx = ship.x + (x - ship.x) * k, nz = ship.z + (z - ship.z) * k; ship.vx = (nx - ship.x) / dt; ship.vz = (nz - ship.z) / dt; ship.x = nx; ship.z = nz; }
  }
}
