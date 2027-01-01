import { expect, test } from "bun:test";
import { TALL, WIDE } from "@/components/harbour/harbour";
import { route, sail } from "@/components/harbour/traffic";
import { itemAt, swap } from "@/lib/list";
import type { Vessel } from "@/components/harbour/traffic";

/**
 * Sails the real ships with the real harbour control, without a picture. A visitor picks one role
 * after another, often before the ships have arrived. Hulls may never touch, and everyone must arrive.
 */
const SEED = Number(process.env.SEED ?? 5),
  CHANGES = 60;
/** When there is no way through at once, every ship waits and the harbour asks again on each frame. Longer than this looks stuck. */
const LONGEST_WAIT = 60;
const FRAME = 1 / 60,
  HULL_WIDTH = 4,
  HALF_KEEL = 4,
  ARRIVED = 1.2,
  PATIENCE = 20;

/** The same numbers for the same seed, so a failure can be seen again */
function dice(seed: number) {
  let now = seed;
  return () => (now = (now * 16807) % 2147483647) / 2147483647;
}
function shuffled<T>(list: readonly T[], roll: () => number) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) swap(out, i, Math.floor(roll() * (i + 1)));
  return out;
}

/** A ship turns the way harbour.ts turns it: along its course when moving, to its berth angle at rest */
function steer(ship: Vessel) {
  const moving = Math.hypot(ship.vx, ship.vz) > 2.4;
  const want = moving
    ? Math.atan2(-ship.vx, ship.vz)
    : Math.PI + (ship.goalX > 2 ? 0.62 : ship.goalX < -2 ? -0.62 : 0.5);
  ship.turn +=
    Math.atan2(Math.sin(want - ship.turn), Math.cos(want - ship.turn)) * (1 - Math.exp(-FRAME * (moving ? 3.2 : 1.8)));
}
/** Nine points along the middle of a hull */
const keel = (s: Vessel) =>
  Array.from({ length: 9 }, (_, i): Point => {
    const k = (i / 8 - 0.5) * 2 * HALF_KEEL;
    return [s.x - Math.sin(s.turn) * k, s.z + Math.cos(s.turn) * k];
  });
type Point = [number, number];
const between = (a: Point[], b: Point[]) =>
  Math.min(...a.flatMap((p) => b.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
const away = (s: Vessel) => Math.hypot(s.goalX - s.x, s.goalZ - s.z);

for (const [screen, berths] of [
  ["wide", WIDE],
  ["phone", TALL],
] as const) {
  test(`ships never touch and always arrive on a ${screen} screen`, () => {
    const roll = dice(SEED);
    const [first, ...others] = berths,
      ship = ([x, z]: Point): Vessel => ({ x, z, vx: 0, vz: 0, goalX: x, goalZ: z, turn: Math.PI });
    const fleet: [Vessel, ...Vessel[]] = [ship(first), ...others.map(ship)];
    for (let change = 1; change <= CHANGES; change++) {
      const where = `Change ${change} on the ${screen} screen. See it again with: SEED=${SEED} bun run test`;
      shuffled(berths, roll).forEach(([goalX, goalZ], i) => Object.assign(itemAt(fleet, i), { goalX, goalZ }));
      for (let round = 0; !route(fleet, round); round++) {
        if (round >= LONGEST_WAIT)
          throw new Error(
            `Harbour control found no way through in ${LONGEST_WAIT} frames, so the ships are stuck. ${where}`,
          );
        const before = fleet.map((ship) => ({ ship, x: ship.x, z: ship.z }));
        sail(fleet, 0, FRAME);
        if (before.some(({ ship, x, z }) => Math.hypot(ship.x - x, ship.z - z) > 0.01))
          throw new Error(
            `A ship sails although it has no route, so it can cross another one. It has to wait. ${where}`,
          );
      }
      // Every third time the visitor changes their mind while the ships are still under way
      const leaveAt = change % 3 === 0 && change < CHANGES ? 1 + roll() * 3 : PATIENCE;
      let clock = 0;
      for (; clock < leaveAt && fleet.some((s) => away(s) >= ARRIVED); clock += FRAME) {
        sail(fleet, clock, FRAME);
        fleet.forEach(steer);
        const hulls = fleet.map((ship, name) => ({ ship, name, line: keel(ship) }));
        for (const a of hulls)
          for (const b of hulls.slice(a.name + 1)) {
            // on purpose: hulls this far apart cannot touch, and that is quick to see
            if (Math.hypot(a.ship.x - b.ship.x, a.ship.z - b.ship.z) > 2 * HALF_KEEL + HULL_WIDTH) continue;
            const gap = between(a.line, b.line) - HULL_WIDTH;
            if (gap < 0)
              throw new Error(
                `Ships ${a.name} and ${b.name} touch after ${clock.toFixed(1)} s: their hulls overlap by ${(-gap).toFixed(1)}. ${where}`,
              );
          }
      }
      if (leaveAt === PATIENCE && clock >= PATIENCE)
        throw new Error(
          `Ships ${fleet.flatMap((s, i) => (away(s) >= ARRIVED ? [i] : [])).join(", ")} did not reach their berths in ${PATIENCE} s. ${where}`,
        );
    }
    expect(fleet.every((s) => away(s) < ARRIVED)).toBe(true);
    // It takes about a second. A computer that is busy with other work may need longer, and that is not a mistake.
  }, 60_000);
}
