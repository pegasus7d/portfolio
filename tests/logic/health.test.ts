import { expect, test } from "bun:test";
import { covered, measured, packages, rules, slowest, tests, twice, verdict } from "@/scripts/health/read.mjs";

/** A health screen that says Good when something is wrong is worse than none */
const most = {
  percent: 98,
  lines: 100,
  files: [
    { file: "lib/a.ts", missed: [] },
    { file: "lib/b.ts", missed: [3, 7] },
  ],
};

test("a check that could not run is broken, never good", () => {
  expect(tests(false, "command not found", "bun run test").word).toBe("Broken");
  expect(tests(true, "nothing here", "bun run test").word).toBe("Broken");
  expect(rules(false, "eslint crashed", true)).toMatchObject({ word: "Broken", says: "it could not run" });
  expect(rules(true, "", false).word).toBe("Broken");
});
test("things to clean up are counted, and a search that crashed is broken", () => {
  expect(twice(false, "Twice: 3 things to repair.")).toMatchObject({
    word: "Look at this",
    says: "3 things to repair",
  });
  expect(twice(true, "Clean: nothing is written twice. (10 known, each with its reason)").says).toBe(
    "nothing new, 10 known with a reason",
  );
  expect(twice(false, "TypeError").word).toBe("Broken");
});
test("the number of tests is read from both test programs", () => {
  expect(tests(true, " 17 pass\n 0 fail", "x").says).toBe("all 17 passed");
  expect(tests(false, "  2 failed\n  105 passed (50s)", "x").says).toBe("2 of 107 failed");
  expect(tests(true, "  2 skipped\n  105 passed (50s)", "x").word).toBe("Look at this");
});
test("the slowest tests come first, in seconds", () => {
  const said =
    "  ✓  1 [flat] › tests/e2e/a.e2e.ts:3:1 › opens (900ms)\n  ✓  2 [3d] › tests/e2e/b.e2e.ts:9:1 › sails (1.2m)\n  ✓  3 [flat] › tests/e2e/a.e2e.ts:7:1 › closes (4.5s)\n";
  expect(slowest(said)).toEqual([
    { name: "b.e2e.ts:9:1 › sails", seconds: 72 },
    { name: "a.e2e.ts:7:1 › closes", seconds: 4.5 },
    { name: "a.e2e.ts:3:1 › opens", seconds: 0.9 },
  ]);
});
test("one line without a test is enough to stop, and it is named", () => {
  expect(covered(most, 98).word).toBe("Good");
  const less = covered(most, 98.1);
  expect(less).toMatchObject({ word: "Broken", says: "2 lines without a test, 98% of 100 ran instead of 98.1%" });
  expect(less.fix).toContain("lib/b.ts:3,7.");
  expect(less.fix).not.toContain("lib/a.ts");
});
test("no answer from the internet is not the same as no problems", () => {
  expect(packages("error: could not connect")).toBeUndefined();
  expect(packages("bun audit v1\n{}")?.word).toBe("Good");
  expect(packages('{"next":[{"severity":"high"},{"severity":"low"}]}')).toMatchObject({
    word: "Look at this",
    says: "2 known problems, 1 serious",
  });
});
test("the first line names the worst thing", () => {
  const good = { title: "Types", word: "Good" },
    look = { title: "Dead code", word: "Look at this" },
    broken = { title: "Rules", word: "Broken" };
  expect(verdict([good]).says).toBe("Everything is fine.");
  expect(verdict([good, { ...good, old: true }]).says).toStartWith("Good so far, but 1 slow check is older");
  expect(verdict([good, look]).says).toBe("Nothing is broken. Look at: Dead code.");
  expect(verdict([good, look, broken])).toEqual({
    word: "Broken",
    says: "Broken: Rules. Repair this before you publish.",
  });
});
test("speed numbers get old, and half of them is not all of them", () => {
  const page = "Measured on 2027-01-01 at commit 8c5231e, against d7a7292.",
    day = (n: number) => Date.parse("2027-01-01") + n * 86_400_000;
  expect(measured(page, "3", day(30))).toMatchObject({
    word: "Good",
    says: "measured at 8c5231e, 3 changes to the site since then",
  });
  expect(measured(page, "3", day(31)).word).toBe("Look at this");
  expect(measured(`Times and frames are still to be measured.\n${page}`, "0", day(1)).word).toBe("Look at this");
  expect(measured("no numbers here", "0").says).toBe("nothing measured yet");
});
