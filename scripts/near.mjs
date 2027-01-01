/**
 * The tests that your change can reach, and no others: bun run test:near
 * All quick tests, and the browser tests that came past the changed files in the last full run (`bun run ci`). The list
 * is only as new as that run, so before a push everything runs anyway.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { load } from "./health/saved.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).split("\n").filter(Boolean);
const changed = [
  ...new Set([...git("diff", "--name-only", "HEAD"), ...git("ls-files", "-o", "--exclude-standard")]),
].filter((f) => existsSync(f));
const reached = load("reach")?.reached,
  tests = new Set();
if (!reached) {
  console.error(
    "Nobody knows yet which test reaches which file.\n    Fix: run `bun run ci` once. It writes that down.",
  );
  process.exit(1);
}

/** Changed files that the last full run did not know, so any test may be the one */
const unknown = [];
for (const file of changed) {
  if (
    /^(docs|eslint-rules|scripts|tests\/logic|tests\/dev)\/|\.md$|\.githooks/.test(file) &&
    !file.startsWith("content/")
  )
    continue;
  if (/^tests\/e2e\/.*\.e2e\.ts$/.test(file)) {
    tests.add(path.basename(file, ".ts"));
    continue;
  }
  // A style belongs to the parts in the same folder
  const near = file.endsWith(".css")
    ? Object.keys(reached).filter((f) => path.dirname(f) === path.dirname(file))
    : [file].filter((f) => f in reached);
  if (!near.length) unknown.push(file);
  for (const one of near) for (const test of reached[one]) tests.add(test);
}
const run = (command, ...args) => spawnSync(command, args, { stdio: "inherit" }).status === 0;
if (!run("bun", "run", "test")) process.exit(1);
if (unknown.length) console.log(`All browser tests run, because nobody knows who reaches: ${unknown.join(", ")}`);
else if (!tests.size) {
  console.log("Your change reaches no browser test.");
  process.exit(0);
} else console.log(`Browser tests that your change can reach: ${[...tests].sort().join(", ")}`);
process.exit(run("bun", "run", "test:e2e", ...(unknown.length ? [] : [...tests].map((t) => `/${t}.ts`))) ? 0 : 1);
