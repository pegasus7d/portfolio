/**
 * How much of our code runs in the tests: bun run coverage
 * It joins what ran in the quick tests, in the browser tests and while building the pages, line by line, and stops when
 * the number falls. `bun run ci` collects all three first.
 */
import { existsSync, readFileSync } from "node:fs";
import { ourFiles, stepsOf } from "./ours.mjs";
import { readRan } from "./ran.mjs";
import { BROKEN, covered } from "./read.mjs";
import { save } from "./saved.mjs";

/** Where the tests and the build leave what ran */
const RAW = "node_modules/.cache/ran";

/** The lines that `bun test --coverage` saw running, for each file */
function quickTests(file) {
  const seen = new Map();
  if (!existsSync(file)) return seen;
  for (const part of readFileSync(file, "utf8").split("end_of_record")) {
    const name = part.match(/^SF:(.+)$/m)?.[1];
    if (name) seen.set(name, new Set([...part.matchAll(/^DA:(\d+),([1-9]\d*)/gm)].map((m) => Number(m[1]))));
  }
  return seen;
}

function coverage(raw, lcov) {
  const names = ourFiles(), browser = readRan(raw, names), quick = quickTests(lcov), files = [];
  for (const file of names) {
    const { steps, lineStarts } = stepsOf(file), places = browser.get(file);
    for (const p of places ?? []) {
      const at = lineStarts[p.line] + p.column;
      // The smallest step around this place
      const step = steps.findLast((s) => s.from <= at && at < s.to);
      if (step) step.ran = step.ran || p.ran;
    }
    const lines = new Map();
    // The build leaves some steps out, like checks for development. A line counts only when all its steps ran.
    for (const { line, ran } of steps) if (ran !== undefined || !places) lines.set(line, (lines.get(line) ?? true) && ran === true);
    for (const line of quick.get(file) ?? []) if (lines.has(line)) lines.set(line, true);
    const missed = [...lines].filter(([, ran]) => !ran).map(([line]) => line);
    if (lines.size) files.push({ file, lines: lines.size, ran: lines.size - missed.length, missed });
  }
  const lines = files.reduce((n, f) => n + f.lines, 0), ran = files.reduce((n, f) => n + f.ran, 0);
  return { percent: Math.round(ran / lines * 1000) / 10, lines, ran, files };
}

if (!existsSync(`${RAW}/lcov.info`)) { console.error("Nothing was collected, so coverage is not known.\n    Fix: run `bun run ci`, which collects it."); process.exit(1); }
const found = coverage(RAW, `${RAW}/lcov.info`), { coverage: floor } = JSON.parse(readFileSync(new URL("limits.json", import.meta.url), "utf8"));
const result = covered(found, floor);
save("coverage", { ...result, files: found.files });
console.log(`Coverage: ${result.says}.`);
if (result.word === BROKEN) { console.error(`    Why: a part without a test can break without anyone noticing.\n    Fix: ${result.fix}`); process.exit(1); }
if (found.percent > floor + 2) console.log(`    Better than the ${floor}% in scripts/health/limits.json. Raise that number, so it cannot slip back.`);
