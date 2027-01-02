import { expect, test } from "bun:test";
import { Mesh, PerspectiveCamera, Points, Texture, Vector3 } from "three";
import { buildLeadingLights } from "@/components/lighthouse/leading/lights";
import { CHART_POINTS, COURSES, ledAt, openAt, pairAt, shownAt } from "@/components/lighthouse/leading/marks";
import { CLOSE, breath, clearOfWords, takeThePilot } from "@/components/lighthouse/leading/pilot";
import { shared } from "@/components/lighthouse/world/glsl";
import type { Shared } from "@/components/lighthouse/world/glsl";
import { LAMP_Y } from "@/components/lighthouse/world/island";
import { openingFlight } from "@/components/lighthouse/world/opening";
import { FACTS } from "@/lib/facts";

/** The screens of the site, with what the page leaves free there: below the menu or the buttons, and above the bar */
const SCREENS = [
  { name: "a computer", w: 1440, h: 900, start: [82, 740], stop: [82, 770], left: 614, tower: 0 },
  { name: "a wide screen", w: 1920, h: 1080, start: [82, 920], stop: [82, 950], left: 854, tower: 0 },
  { name: "a low window", w: 1280, h: 640, start: [82, 480], stop: [82, 530], left: 534, tower: 0 },
  { name: "a phone", w: 390, h: 664, start: [392, 543], stop: [210, 530], left: 0, tower: 0.27 },
  { name: "a tall phone", w: 390, h: 844, start: [392, 723], stop: [210, 710], left: 0, tower: 0.27 },
] as const;

/** The opening on one screen. `look` goes to a place of the flight and lets the picture come to rest there. */
function sail({ w, h, start, stop, left, tower }: (typeof SCREENS)[number]) {
  const camera = new PerspectiveCamera(40, w / h, 0.5, 3000),
    flight = openingFlight(camera),
    pilot = takeThePilot(LAMP_Y, [new Vector3(-18, 19, 5), new Vector3(-9, 19, 2)]);
  flight.resize(w, h);
  Object.assign(pilot.helm, { start: [...start], stops: COURSES.map(() => [...stop]), left, tower, calm: true });
  return {
    ...pilot,
    camera,
    look(at: number, hand?: number) {
      if (hand !== undefined) pilot.helm.hand = hand;
      for (let i = 0; i < 90; i++) {
        flight.pose(at, null);
        camera.lookAt(flight.target);
        pilot.steer(camera, flight.target, at, i ? 1 / 30 : 0, 0);
      }
      return pilot.sight;
    },
  };
}

for (const screen of SCREENS)
  test(`on ${screen.name} both lights are always in the free part of the picture`, () => {
    for (const at of [0, 0.2, 0.5, 0.8, 1, 1.8, 2, 2.8, 3]) {
      const { lamp, near } = sail(screen).look(at),
        top = Math.min(screen.start[0], screen.stop[0]);
      for (const [name, spot] of Object.entries({ lamp, near })) {
        expect(spot.x, `The ${name} is out of the picture at ${at}`).toBeGreaterThan(16);
        expect(spot.x, `The ${name} is out of the picture at ${at}`).toBeLessThan(screen.w - 16);
        expect(spot.y, `The ${name} lies under the menu at ${at}`).toBeGreaterThan(top);
        expect(spot.y, `The ${name} lies under the bar at ${at}`).toBeLessThan(screen.stop[1]);
      }
      expect(near.y, "The near light stands below the far one").toBeGreaterThan(lamp.y + 30);
    }
  });

test("whoever only scrolls meets all three pairs, each at its result", () => {
  for (const screen of SCREENS)
    for (const stop of [1, 2, 3]) {
      const sight = sail(screen).look(stop);
      expect(Math.abs(sight.apart), `The lights of result ${stop} are not in line on ${screen.name}`).toBeLessThan(1);
      expect(sight.met).toBe(true);
      expect(sight.found, "Scrolling finds nothing by hand").toEqual([false, false, false]);
    }
});

test("on the first screen the lights stand apart, and the hand brings them together", () => {
  for (const screen of SCREENS) {
    const ship = sail(screen),
      first = { ...ship.look(0) };
    expect(first.room, `No room to steer on ${screen.name}`).toBe(true);
    expect(
      Math.abs(first.apart),
      `On ${screen.name} they are in line before anybody has done anything`,
    ).toBeGreaterThan(20);
    expect(first.met).toBe(false);
    // Half way the near light is under the hand
    const half = first.lamp.x + first.apart / 2;
    expect(ship.look(0, half).near.x, "The light does not follow the hand").toBeCloseTo(half, 0);
    expect(ship.sight.found[0]).toBe(false);
    const met = ship.look(0, ship.sight.lamp.x);
    expect(Math.abs(met.apart)).toBeLessThan(CLOSE);
    expect(met.found[0]).toBe(true);
    // Found stays found, wherever the hand goes, and the lights stay close
    expect(ship.look(0, screen.w - 20).found[0]).toBe(true);
    expect(Math.abs(ship.sight.apart)).toBeLessThan(CLOSE);
  }
});

/** A mouse that goes once across the whole window in this many seconds, at 60 pictures a second */
function sweep(screen: (typeof SCREENS)[number], at: number, seconds: number, toLeft: boolean) {
  const ship = sail(screen),
    flight = openingFlight(ship.camera),
    steps = Math.round(seconds * 60);
  flight.resize(screen.w, screen.h);
  ship.look(at);
  // A quick hand is gone again before the light has followed it, so it gets another half a second
  for (let i = 0; i <= steps + 30; i++) {
    const way = Math.min(1, i / steps);
    ship.helm.hand = (toLeft ? 1 - way : way) * screen.w;
    flight.pose(at, null);
    ship.camera.lookAt(flight.target);
    ship.steer(ship.camera, flight.target, at, 1 / 60, 0);
    if (ship.sight.found.some(Boolean)) return ship.sight;
  }
  return undefined;
}
test("whoever moves the mouse once across the window finds the line, slowly or quickly", () => {
  for (const screen of SCREENS)
    for (const seconds of [0.5, 1, 1.75, 2.5, 3.5])
      for (const toLeft of [true, false])
        expect(
          sweep(screen, 0, seconds, toLeft)?.found[0],
          `Across ${screen.name} in ${seconds} s, to the ${toLeft ? "left" : "right"}`,
        ).toBe(true);
});

test("no result is found while one of its two lights is outside of the free part of the picture", () => {
  const found = new Set<number>();
  for (const screen of SCREENS)
    for (let at = 1.4; at < 3; at += 0.05) {
      const sight = sweep(screen, at, 0.5, false);
      // on purpose: between two results there is nothing to find. What has to be found is counted below
      if (!sight) continue;
      found.add(sight.found.indexOf(true));
      for (const { x, y } of [sight.lamp, sight.near]) {
        const where = `At ${at.toFixed(2)} on ${screen.name}`;
        expect(x, where).toBeGreaterThan(0);
        expect(x, where).toBeLessThan(screen.w);
        expect(y, where).toBeGreaterThan(screen.stop[0] - 2);
        expect(y, where).toBeLessThan(screen.stop[1] + 2);
      }
    }
  expect([...found].toSorted(), "Both can still be found by hand").toEqual([1, 2]);
});

test("the words of a result come together with its light, and never later", () => {
  for (const screen of SCREENS)
    for (const at of [1.52, 1.56, 1.6, 1.66, 2.52, 2.56, 2.6, 2.64, 2.68, 2.72]) {
      const ship = sail(screen),
        { lamp } = ship.look(at),
        sight = ship.look(at, lamp.x);
      // The lamps and the sparks light up when the two meet
      expect(sight.found[at < 2 ? 1 : 2], `At ${at} on ${screen.name}`).toBe(sight.met);
    }
});

test("the viewer is never turned far", () => {
  const ship = sail(SCREENS[0]),
    from = Math.atan2(-34, 98);
  const turned = () => Math.abs(Math.atan2(ship.camera.position.x, ship.camera.position.z) - from) * (180 / Math.PI);
  for (const hand of [1e5, -1e5]) {
    ship.look(0, hand);
    expect(turned(), "So much turning could make somebody dizzy").toBeLessThan(14.5);
  }
});

test("without room there is nothing to steer, and the result comes with the scroll", () => {
  const ship = sail(SCREENS[0]);
  ship.helm.fits = false;
  expect(ship.look(0).room).toBe(false);
  expect(ship.look(0, ship.sight.lamp.x).found[0]).toBe(false);
  expect(ship.look(1).met).toBe(true);
  // Before the page has been read there is nothing to go by, so the picture stays as the flight made it
  const early = sail(SCREENS[0]);
  early.helm.start = [0, 0];
  expect(early.look(0).lamp).toEqual({ x: 0, y: 0 });
});

test("the second and the third result can be found earlier by hand, and a pair forgets the hand of the one before", () => {
  const ship = sail(SCREENS[0]);
  // On its own side of the tower, so the first pair does not meet
  ship.look(0, 1200);
  ship.look(1.62);
  expect(ship.helm.hand).toBeUndefined();
  expect(Math.abs(ship.sight.apart), "It is in line before the visitor has come there").toBeGreaterThan(CLOSE);
  expect(ship.look(1.62, ship.sight.lamp.x).found).toEqual([false, true, false]);
});

test("somebody who has not moved yet sees the light move by itself, but never all the way", () => {
  const ship = sail(SCREENS[0]),
    { rest } = { ...ship.look(0) },
    flight = openingFlight(ship.camera);
  flight.resize(1440, 900);
  const swing = (calm: boolean) => {
    ship.helm.calm = calm;
    return Array.from({ length: 200 }, (_, i) => {
      flight.pose(0, null);
      ship.camera.lookAt(flight.target);
      ship.steer(ship.camera, flight.target, 0, 0.1, 5 + i * 0.1);
      return Math.abs(ship.sight.apart);
    });
  };
  const moves = swing(false);
  expect(Math.min(...moves)).toBeGreaterThan(Math.abs(rest) * 0.5);
  expect(Math.min(...moves)).toBeLessThan(Math.abs(rest) * 0.7);
  const waits = swing(true).slice(60);
  expect(Math.max(...waits) - Math.min(...waits), "It moves for somebody who wants less motion").toBeLessThan(1);
});

test("one pair leaves before the next comes, and a hand can only find what has not been brought by the scroll", () => {
  expect([0, 0.4, 1, 1.4, 1.6, 2, 2.6, 3, 4].map(pairAt)).toEqual([0, 0, 0, 0, 1, 1, 2, 2, 2]);
  for (const at of [1.5, 2.5]) expect(shownAt(at), `Two pairs at ${at}`).toBe(0);
  expect([1, 2, 3].map((at) => shownAt(at))).toEqual([1, 1, 1]);
  expect([1, 2, 3].map(ledAt)).toEqual([1, 1, 1]);
  expect([0, 0.4, 0.9, 1.1, 1.7, 2, 2.7, 3.2].map(openAt)).toEqual([
    true,
    true,
    false,
    false,
    true,
    false,
    true,
    false,
  ]);
});

test("the beams of the first screen pass over the words, and the two lights take turns slowly", () => {
  const viewer = new Vector3(0, 7, 100);
  // A beam that comes towards the viewer rises in the picture. On a phone both lie nearly level
  for (let t = 0; t < 20; t++) {
    expect(Math.cos(clearOfWords(viewer, t, false))).toBeGreaterThan(0.02);
    expect(Math.abs(Math.cos(clearOfWords(viewer, t, true)))).toBeLessThan(0.25);
  }
  const times = Array.from({ length: 340 }, (_, i) => breath(i / 50)),
    changes = times.filter((much, i) => i && much > 0.5 !== (times[i - 1] ?? 0) > 0.5).length;
  expect(changes / 6.8, "A light that flashes three times a second can hurt").toBeLessThan(1);
});

/** Everything that is drawn: one draw call each */
const build = () => {
  const lights = buildLeadingLights(shared() as Shared, new Texture(), new Float32Array(360).fill(40), LAMP_Y);
  lights.chart = Array.from({ length: CHART_POINTS }, (_, i) => [i * 10, 0]);
  const scene = { met: true, room: true, seconds: 1, step: 0, calm: false, upright: false, high: 900 };
  return {
    lights,
    at(at: number, met = true) {
      const lamp = lights.move(at, { ...scene, met }),
        drawn: (Mesh | Points)[] = [];
      lights.group.traverseVisible((o) => {
        if (o instanceof Mesh || o instanceof Points) drawn.push(o);
      });
      return { lamp, drawn, points: drawn.filter((o) => o instanceof Points) };
    },
  };
};
test("each pair brings its own light: a lane, a lamp for each integration, a spark for each commit", () => {
  const { at } = build(),
    many = (place: number, met?: boolean) =>
      at(place, met).points.map(({ geometry }) => geometry.getAttribute("position").count);
  expect(many(1)).toEqual([]);
  expect(many(1.7, false), "The lamps of the shore are lit before the lights meet").toEqual([]);
  expect(many(2)).toEqual([FACTS.integrations]);
  expect(many(3)).toEqual([FACTS.commits]);
  expect(many(3.8), "The sparks go on until the map").toEqual([FACTS.commits]);
  expect(many(4)).toEqual([]);
  expect(at(3.7).drawn.length, "The pair itself is gone").toBe(1);
});

test("where two lights have no room on the first screen, nothing of them is drawn there", () => {
  const { lights } = build(),
    seen = (at: number) => {
      lights.move(at, { met: false, room: false, seconds: 1, step: 0, calm: false, upright: true, high: 900 });
      return lights.group.children.some((part) => part.visible);
    };
  expect(seen(0), "The cord ends behind the button of the highlights").toBe(false);
  expect(seen(1), "They come with the result").toBe(true);
});

test("the leading lights stay inside their budget, and bring no real light", () => {
  const { at, lights } = build();
  for (const place of [0, 1, 2, 3]) {
    const { drawn } = at(place);
    expect(drawn.length, `Draw calls at result ${place}`).toBeLessThanOrEqual(6);
    const triangles = drawn.reduce(
      (sum, o) => sum + (o instanceof Mesh ? (o.geometry.index ?? o.geometry.getAttribute("position")).count / 3 : 0),
      0,
    );
    expect(triangles).toBeLessThan(5000);
  }
  lights.group.traverse((o) => expect("isLight" in o, "A real light would build every material again").toBe(false));
});

test("the lamp of the tower gives way while the near light shines, and both burn steadily in line", () => {
  const { lights } = build(),
    lamp = (seconds: number, met: boolean, calm = false) =>
      lights.move(0, { met, room: true, seconds, step: 0, calm, upright: false, high: 900 });
  const turns = Array.from({ length: 34 }, (_, i) => lamp(i / 10, false));
  expect(Math.min(...turns)).toBeLessThan(0.5);
  expect(Math.max(...turns)).toBeGreaterThan(0.95);
  expect(lamp(0.5, true)).toBeCloseTo(lamp(2.4, true), 3);
  expect(lamp(0.5, false, true)).toBe(lamp(2.4, false, true));
  expect(lights.move(4, { met: false, room: true, seconds: 0, step: 0, calm: false, upright: false, high: 900 })).toBe(
    1,
  );
});
