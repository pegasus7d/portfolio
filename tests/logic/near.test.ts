import { expect, test } from "bun:test";
import { choose } from "@/scripts/near/choose.mjs";

const reached = {
  "app/global-error.tsx": ["trouble.e2e"],
  "components/play/Race.tsx": ["demos.e2e", "calm.e2e"],
  "components/play/Posts.tsx": ["by-hand.e2e"],
};
const near = (...changed: string[]) => choose(changed, reached, (file: string) => !file.includes("gone"));

test("a changed part brings the tests that came past it, and its style those of the whole folder", () => {
  expect(near("components/play/Race.tsx")).toEqual({ tests: ["calm.e2e", "demos.e2e"], unknown: [] });
  expect(near("components/play/race.css").tests).toEqual(["by-hand.e2e", "calm.e2e", "demos.e2e"]);
});

test("a shared style and a file nobody knows bring every test", () => {
  const all = ["app/names.css", "package.json", "tests/e2e/site.ts"];
  expect(near(...all).unknown).toEqual(all);
});

test("a changed browser test brings itself, and one that is gone brings nothing", () => {
  expect(near("tests/e2e/hero.e2e.ts", "tests/e2e/gone.e2e.ts")).toEqual({ tests: ["hero.e2e"], unknown: [] });
});

test("documents, rules and scripts reach no page", () => {
  expect(near("AGENTS.md", "eslint-rules/even.mjs", "scripts/near.mjs")).toEqual({ tests: [], unknown: [] });
});
