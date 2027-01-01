/**
 * The tests that your change can reach, and no others: bun run test:near
 * Your change is what is not committed yet. With everything committed, or with `bun run test:near main`, it is all that
 * your branch has and main has not.
 * It runs all quick tests, and the browser tests that came past the changed files in the last full run (`bun run ci`) of
 * any worktree. The list is only as new as that run, so before a push everything runs anyway.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { loadShared } from "./health/saved.mjs";
import { choose } from "./near/choose.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).split("\n").filter(Boolean);
/** A file with a new name counts twice: the old one is gone, and the new one is there */
const since = (commit) => [
  ...new Set([...git("diff", "--name-only", "--no-renames", commit), ...git("ls-files", "-o", "--exclude-standard")]),
];
const reached = loadShared("reach")?.reached;
if (!reached) {
  console.error(
    "Nobody knows yet which test reaches which file.\n    Fix: run `bun run ci` once, in any worktree. It writes that down.",
  );
  process.exit(1);
}

let changed = since("HEAD");
if (!changed.length || process.argv.includes("main")) {
  changed = since(git("merge-base", "main", "HEAD")[0]);
  console.log(`Compared with main: ${changed.length} changed files.`);
}
const { tests, unknown } = choose(changed, reached, existsSync);
const run = (command, ...args) => spawnSync(command, args, { stdio: "inherit" }).status === 0;
if (!run("bun", "run", "test")) process.exit(1);
if (unknown.length) console.log(`All browser tests run, because nobody knows who reaches: ${unknown.join(", ")}`);
else if (!tests.length) {
  console.log("Your change reaches no browser test.");
  process.exit(0);
} else console.log(`Browser tests that your change can reach: ${tests.join(", ")}`);
process.exit(run("bun", "run", "test:e2e", ...(unknown.length ? [] : tests.map((t) => `/${t}.ts`))) ? 0 : 1);
