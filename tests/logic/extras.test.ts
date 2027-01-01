import { expect, test } from "bun:test";
import { DataTexture, DataUtils, InstancedBufferGeometry, Light, Mesh, Object3D, ShaderMaterial, Texture } from "three";
import { buildExtras } from "@/components/lighthouse/world/extras";
import type { Extra, Moment } from "@/components/lighthouse/world/extras";
import { shared } from "@/components/lighthouse/world/glsl";
import type { Shared } from "@/components/lighthouse/world/glsl";

const build = () => buildExtras(shared() as Shared, new Texture(), new Float32Array(360).fill(30), async () => {});
/** Built once: the swell around the islands takes a moment to work out */
const extras = await build();
const at = (place: number, more: Partial<Moment> = {}): Moment => ({
  place,
  progress: place > 0 ? 1 : 0,
  seconds: 0,
  storm: 0,
  boat: undefined,
  ...more,
});
/** Everything of an extra that is drawn: one draw call each */
function drawn({ group }: Extra) {
  const all: Mesh[] = [];
  const isMesh = (o: Object3D): o is Mesh => o instanceof Mesh;
  group.traverseVisible((o) => {
    if (isMesh(o)) all.push(o);
  });
  return all;
}
const triangles = ({ geometry: g }: Mesh) =>
  ((g.index ?? g.getAttribute("position")).count / 3) *
  (g instanceof InstancedBufferGeometry
    ? Math.min(
        ...Object.values(g.attributes).flatMap((a) =>
          "isInstancedBufferAttribute" in a ? [(a as { count: number }).count] : [],
        ),
      )
    : 1);

/** The chapters, each at its rest. The storm is at its worst. */
const CHAPTERS = {
  opening: at(0),
  map: at(0, { progress: 1 }),
  projects: at(1),
  harbour: at(2),
  storm: at(3, { storm: 1 }),
  sunrise: at(4),
};

test("in no chapter do the extras cost more than was agreed", () => {
  for (const [name, now] of Object.entries(CHAPTERS)) {
    extras.forEach((e) => e.show(e.here(now)));
    const all = extras.flatMap(drawn);
    expect(all.length, `Draw calls in the chapter ${name}`).toBeLessThanOrEqual(6);
    expect(
      all.reduce((sum, mesh) => sum + triangles(mesh), 0),
      `Triangles in the chapter ${name}`,
    ).toBeLessThanOrEqual(20_000);
  }
});

test("each extra has its chapter, and is not drawn at all when it is switched off", () => {
  const shownIn = (now: Moment) => extras.filter((e) => e.here(now) > 0).map((e) => e.name);
  expect(Object.values(CHAPTERS).map(shownIn)).toEqual([
    ["sky"],
    ["swell"],
    ["sky"],
    ["quay", "sky"],
    ["storm"],
    ["flock"],
  ]);
  for (const extra of extras) {
    extra.show(1);
    expect(drawn(extra).length, `${extra.name} is on`).toBeGreaterThan(0);
    extra.show(0);
    expect(drawn(extra).length, `${extra.name} is off, and still costs draw calls`).toBe(0);
  }
});

test("no extra brings a light, or three.js would build every material again when it comes", () => {
  for (const { name, group } of extras)
    group.traverse((o) =>
      expect(o instanceof Light, `${name} has a real light. Let it glow in its own shader`).toBe(false),
    );
});

test("the same night on every visit, so pictures can be compared", async () => {
  const points = (all: Extra[]) =>
    all.flatMap((extra) => {
      extra.show(1);
      return drawn(extra).flatMap(({ geometry }) => Object.values(geometry.attributes).map((a) => [...a.array].join()));
    });
  expect(points(await build())).toEqual(points(extras));
});

/** A number or a place that an extra hands to its shader */
const told = (extra: Extra | undefined, name: string): unknown => {
  extra?.show(1);
  for (const { material } of extra ? drawn(extra) : [])
    if (material instanceof ShaderMaterial && material.uniforms[name]) return material.uniforms[name].value;
  return undefined;
};
test("the birds set off when somebody arrives, and the spray follows the boat", () => {
  const [flock, storm] = ["flock", "storm"].map((name) => extras.find((e) => e.name === name));
  for (let second = 0; second < 20; second++) flock?.move?.(at(1, { seconds: second }));
  expect(told(flock, "uSince"), "Nobody is there, so they wait").toBe(0);
  for (let frame = 1; frame <= 120; frame++) flock?.move?.(at(4, { seconds: 19 + frame / 60 }));
  expect(told(flock, "uSince")).toBeCloseTo(2, 3);

  const boat = new Object3D();
  boat.position.set(10, 0, -40);
  boat.updateMatrixWorld();
  storm?.move?.(at(3, { storm: 1, boat, free: { x: 0.75, y: 0.5, wide: 0.5, high: 0.5 } }));
  expect(told(storm, "uBow")).toMatchObject({ x: 10, y: 1, z: -34 });
  expect(told(storm, "uFree"), "The cloud stays dark behind the words, which end here").toMatchObject({
    x: 0.5,
    y: 0.25,
  });
});

test("the swell runs straight over deep water, and comes later and lower behind an island", () => {
  const map = told(
    extras.find((e) => e.name === "swell"),
    "uLate",
  );
  if (!(map instanceof DataTexture) || !(map.image.data instanceof Uint16Array))
    throw new Error("The swell has no map");
  const { data, width } = map.image;
  /** How late a wave is at a place, in metres of its way, and how high it still is. In metres from the lighthouse, as in swell-lines.ts */
  const wave = (x: number, z: number) => {
    const i = (Math.round((z + 480) / 5) * width + Math.round((x + 210) / 5)) * 2;
    return { late: DataUtils.fromHalfFloat(data[i] ?? NaN), high: DataUtils.fromHalfFloat(data[i + 1] ?? NaN) };
  };
  const open = wave(300, 260),
    behind = wave(18, -70),
    land = wave(0, 0);
  expect(open.late, "Nothing is in its way here").toBeLessThan(behind.late / 2);
  expect(behind.late, "It has to go around").toBeGreaterThan(10);
  expect(behind.high, "It lost strength on the way around").toBeLessThan(open.high * 2);
  expect(land.high, "No waves on land").toBe(0);
});

test("an upright screen does without the harbour wall, and its birds are close from the beginning", () => {
  const [quay, flock] = ["quay", "flock"].map((name) => extras.find((e) => e.name === name));
  expect(quay?.here(at(2, { tall: true })), "The dearest of all, for one lamp at the edge").toBe(0);
  expect(quay?.here(at(2, { tall: false }))).toBe(1);
  flock?.move?.(at(1, { tall: true }));
  expect(told(flock, "uSince")).toBeGreaterThan(2);
});
