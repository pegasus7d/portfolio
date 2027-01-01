/**
 * Keeps the last result of every check in .health/, which git and the site leave out. A result remembers a print of
 * the files it was made from, so an old result can say that the code has changed since.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

/** The push hook checks a copy of the project, and sends its results back here */
export const DIR = path.resolve(process.env.HEALTH_DIR || ".health");
const MOST_RUNS = 30;

/** The same print means the same code, whatever the date or the branch. Documents do not change a result. */
export function print() {
  // A long run belongs to the code it started with, also when someone goes on writing meanwhile
  if (process.env.HEALTH_PRINT) return process.env.HEALTH_PRINT;
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], {
    encoding: "utf8",
    maxBuffer: 1e8,
  }).split("\0");
  const all = createHash("sha256");
  for (const file of files.sort())
    if (file && !/^(docs\/|[^/]*\.md$)/.test(file) && existsSync(file)) all.update(file).update(readFileSync(file));
  return all.digest("hex").slice(0, 16);
}

export function load(name, dir = DIR) {
  try {
    return JSON.parse(readFileSync(path.join(dir, `${name}.json`), "utf8"));
  } catch {
    return undefined; /* never run here: the health page says so */
  }
}

/** `numbers` are the ones worth following over time, like { "% of lines": 88.8 } */
export function save(name, result, now = print()) {
  const runs = load(name)?.runs ?? [],
    last = runs.at(-1),
    run = { at: Date.now(), print: now, numbers: result.numbers };
  // Asking twice about the same code is one point in the line, not two
  if (last?.print === now) runs.pop();
  const saved = { ...result, at: run.at, print: now, runs: [...runs, run].slice(-MOST_RUNS) };
  mkdirSync(DIR, { recursive: true });
  writeFileSync(path.join(DIR, `${name}.json`), JSON.stringify(saved));
  return saved;
}

/** Git's own folder is the one place that all worktrees share */
const shared = () =>
  path.resolve(execFileSync("git", ["rev-parse", "--git-common-dir"], { encoding: "utf8" }).trim(), "health");
export const loadShared = (name) => load(name, shared());

/** For what every worktree may use, whoever found it out. The last one to write wins. */
export function saveShared(name, result) {
  mkdirSync(shared(), { recursive: true });
  writeFileSync(path.join(shared(), `${name}.json`), JSON.stringify({ ...result, at: Date.now() }));
}
