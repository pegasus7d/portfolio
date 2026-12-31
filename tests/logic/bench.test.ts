import { expect, test } from "bun:test";
import { compare, middle, told } from "@/scripts/bench/sum.mjs";
import { troubles } from "@/scripts/bench/quiet.mjs";

/** A speed number that flatters us is worse than none */
test("a side only wins when none of its runs reaches the other side", () => {
  expect(compare([100, 101, 102, 103, 104], [80, 81, 82, 83, 84])).toBe("better");
  expect(compare([100, 101, 102, 103, 104], [80, 81, 82, 83, 100])).toBe("no clear difference");
  expect(compare([80, 81, 82, 83, 84], [100, 101, 102, 103, 104])).toBe("worse");
  expect(compare([50, 51, 52, 53, 54], [60, 60, 60, 60, 60], true)).toBe("better");
  expect(compare([60, 60, 60, 60, 60], [60, 60, 60, 60, 60], true)).toBe("the same");
});
test("fewer than five runs prove nothing, however good they look", () => {
  expect(compare([100, 100, 100, 100], [1, 1, 1, 1])).toBe("too few runs");
});
test("a number is always written with its range and its runs", () => {
  expect(middle([9, 1, 5])).toBe(5);
  expect(middle([1, 2, 3, 10])).toBe(2.5);
  expect(told([3, 1, 2], (n: number) => `${n} KB`)).toBe("2 KB (1 KB to 3 KB, 3 runs)");
  expect(told([], String)).toBe("not there");
});
test("a busy computer, or another agent's browser, disturbs a run", () => {
  expect(troubles(7.9, [])).toEqual([]);
  expect(troubles(8, [])).toEqual(["load 8.0"]);
  expect(troubles(2, ["join has a build"])).toEqual(["join has a build"]);
});
