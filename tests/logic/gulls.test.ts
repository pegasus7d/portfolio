import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { shared } from "@/components/lighthouse/world/glsl";
import { buildBirds } from "@/components/lighthouse/world/life";

/** The stars that visitors look for have four points. A gull with straight wings and a long body has them too. */
test("a gull cannot be taken for a star: its wings are bent, and its body is short", () => {
  const at = buildBirds(shared(), new Vector3()).geometry.getAttribute("position"),
    corners = Array.from({ length: at.count }, (_, i) => ({ x: at.getX(i), y: at.getY(i), z: at.getZ(i) }));
  const span = 2 * Math.max(...corners.map(({ x }) => x)),
    tip = corners.find(({ x }) => x === span / 2),
    body = corners.filter(({ x }) => Math.abs(x) < 0.15).map(({ z }) => z),
    elbow = corners.filter(({ x }) => x > 0.5 && x < span / 2).toSorted((a, b) => b.y - a.y)[0];
  if (!tip || !elbow) throw new Error("A gull has lost its wings. See buildBirds() in life.ts.");
  expect((Math.max(...body) - Math.min(...body)) / span, "As long as this it is a cross").toBeLessThan(0.28);
  expect(elbow.y - tip.y, "From ahead: the wings rise, and come down again").toBeGreaterThan(0.2);
  expect(elbow.z - tip.z, "From above: the tips point back").toBeGreaterThan(0.45);
});
