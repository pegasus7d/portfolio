import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { MISTAKES } from "@/scripts/mutants/mistakes.mjs";

/** Making all the mistakes takes minutes, so it happens rarely. This is quick, and says at once when a change has made one of them impossible. */
test("every deliberate mistake still fits the code it is made in", () => {
  const old = MISTAKES.filter(
    ({ file, from, to }) => from === to || !existsSync(file) || readFileSync(file, "utf8").split(from).length !== 2,
  ).map(({ name, file }) => `${name} (${file})`);
  expect(
    old,
    "These mistakes can no longer be made, so nobody knows if a test would notice them. Bring them up to date in scripts/mutants/mistakes.mjs.",
  ).toEqual([]);
});

test("every deliberate mistake has a name of its own", () => {
  const names = MISTAKES.map(({ name }) => name);
  expect(new Set(names).size).toBe(names.length);
});
