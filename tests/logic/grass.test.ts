import { expect, test } from "bun:test";
import { TUFTS, grassFrom } from "@/components/lighthouse/world/grass";

test("the meadow is whole from the opening, and most of it is gone from far away", () => {
  expect(grassFrom(104), "From the opening every tuft can be seen").toEqual({ share: 1, tufts: TUFTS });
  expect(grassFrom(190).tufts, "From the harbour and the storm a third is enough").toBeLessThan(TUFTS * 0.35);
});

test("no step of the way takes away many tufts at once, or it would be seen", () => {
  for (let metres = 100; metres < 500; metres++) {
    const gone = grassFrom(metres).tufts - grassFrom(metres + 1).tufts;
    expect(gone, `Between ${metres} and ${metres + 1} metres`).toBeGreaterThanOrEqual(0);
    expect(gone, `Between ${metres} and ${metres + 1} metres`).toBeLessThan(TUFTS * 0.04);
  }
});

test("what still stands a little is always drawn, or it would vanish before it has sunk", () => {
  for (const metres of [120, 150, 165, 180, 400]) {
    const { share, tufts } = grassFrom(metres);
    expect(tufts, `From ${metres} metres`).toBeGreaterThanOrEqual(Math.min(TUFTS, share * 1.1 * TUFTS));
  }
});
