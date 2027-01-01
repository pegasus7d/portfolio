import { expect, test } from "bun:test";
import { Group, PerspectiveCamera, Texture } from "three";
import { buildHarbour } from "@/components/harbour/harbour";

/** The harbour as the 3D world uses it, with ships that have no body: where they go, whose name shows, and where the light rests */
const SLUGS = ["a", "b", "c", "d", "e", "f", "g", "h"],
  FRAME = 1 / 60;
async function open() {
  const harbour = await buildHarbour(
    () => ({ group: new Group(), rock: new Group(), setSpeed: () => {} }),
    new Texture(),
    SLUGS,
    async () => {},
  );
  const camera = new PerspectiveCamera(40, 1.6, 0.5, 3000);
  camera.position.set(-50, 40, -260);
  camera.lookAt(-50, 0, -120);
  camera.updateMatrixWorld();
  return {
    harbour,
    rank: (order: string[]) => harbour.load(order.map((slug, rank) => ({ slug, crates: [], rank }))),
    sail: (frames: number) => {
      for (let f = 0; f < frames; f++) harbour.update(f * FRAME, FRAME, camera);
    },
    where: () => harbour.group.children.map(({ position }) => position.x.toFixed(6)).join(),
    named: () => SLUGS.filter((slug) => harbour.labels.get(slug)?.seen),
  };
}

test("when no ship finds a way at once all of them wait, and then they sail", async () => {
  const { harbour, rank, sail, where } = await open();
  // In 1,440 random changes this happened 7 times. This is one of them, found by trying seeds.
  let now = 3,
    waits = 0;
  const roll = () => (now = (now * 16807) % 2147483647) / 2147483647;
  roll();
  for (let change = 0; change < 5; change++) {
    const before = where();
    rank(
      SLUGS.map((slug) => ({ slug, at: roll() }))
        .sort((a, b) => a.at - b.at)
        .map(({ slug }) => slug),
    );
    sail(1);
    if (change && where() === before) waits++;
    sail(20 + Math.floor(roll() * 160));
  }
  expect(waits, "No ship waited, so this test saw nothing. Look for another seed.").toBeGreaterThan(0);
  const before = where();
  sail(600);
  expect(where(), "The ships wait for ever").not.toBe(before);
  expect(harbour.busy(), "Everybody has arrived, so the world may rest").toBe(false);
});

test("on a phone only the three best ships are there, and only they have a name", async () => {
  const { harbour, rank, sail, named } = await open();
  harbour.setTall(true);
  rank(SLUGS);
  sail(1200);
  expect(harbour.group.children.filter((ship) => ship.visible)).toHaveLength(3);
  expect(named().every((slug) => ["a", "b", "c"].includes(slug))).toBe(true);
});

test("the light rests on the chosen ship, and on the best one while the chosen one is out of sight", async () => {
  const { harbour, rank, sail } = await open();
  harbour.setTall(true);
  rank(SLUGS);
  sail(1200);
  const [best, second] = harbour.group.children;
  harbour.choose("b");
  expect(harbour.lead()).toBe(second?.position);
  harbour.choose("h");
  expect(harbour.lead()).toBe(best?.position);
});
