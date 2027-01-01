/**
 * Do the tests really notice a mistake? This makes one deliberate mistake at a time in important code and runs
 * the test that should catch it. A mistake that no test notices is a hole in the tests, and fails this script.
 * It works in a copy in the temporary folder, so your own files are never touched.
 *
 * bun run test:mutants            all of them, about five minutes
 * bun run test:mutants resume     only those with "resume" in their name
 * PORT=3702 bun run test:mutants  when somebody else is already using it
 */
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { mistakes } from "./health/read.mjs";
import { load, print, save } from "./health/saved.mjs";
import { MISTAKES } from "./mutants/mistakes.mjs";

const wanted = MISTAKES.filter((m) => m.name.includes(process.argv[2] ?? "") || m.test.includes(process.argv[2] ?? ""));
if (!wanted.length) {
  console.error(`No mistake has "${process.argv[2]}" in its name.`);
  process.exit(1);
}

const copy = mkdtempSync(path.join(tmpdir(), "portfolio-mutants-"));
const clean = () => rmSync(copy, { recursive: true, force: true });
process.on("exit", clean);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(1));

for (const name of readdirSync(".")) {
  if ([".git", ".next"].includes(name)) continue;
  // On a Mac this takes no extra space: both folders share the files until one is changed
  if (process.platform === "darwin") spawnSync("cp", ["-Rc", name, copy]);
  else cpSync(name, path.join(copy, name), { recursive: true, verbatimSymlinks: true });
}

/** Runs one test in the copy: did it pass, did it fail, and what did it say */
function run(test) {
  const [command, args] =
    test === "logic"
      ? ["bun", ["test", "tests/logic"]]
      : ["node_modules/.bin/playwright", ["test", "-g", test, "--max-failures=1"]];
  const { status, stdout, stderr } = spawnSync(command, args, {
    cwd: copy,
    encoding: "utf8",
    env: { ...process.env, BUILT: "", COVERAGE: "", PORT: process.env.PORT ?? "3701" },
  });
  const said = stdout + stderr;
  if (status === 0) return { result: "passes" };
  // The test itself has to fail. A build that breaks or a browser that is missing proves nothing.
  const failed = /^\s*[1-9]\d* (failed|fail)\b/m.test(said),
    why = said
      .match(/^\s*(?:\w*Error|error): .+/m)?.[0]
      .trim()
      .slice(0, 160),
    which = said.match(/^ {2}1\) (.+)/m)?.[1];
  return failed && why ? { result: "fails", why, which } : { result: `could not run:\n${said.slice(-1500)}` };
}

const code = print();
const noticed = [];
let proven = true;
let holes = 0;
const complain = (text) => {
  holes++;
  console.error(text);
};
for (const { name, file, from, to, test } of wanted) {
  const target = path.join(copy, file),
    good = readFileSync(target, "utf8");
  if (good.split(from).length !== 2) {
    complain(
      `OLD     ${name}: ${file} no longer has "${from}" exactly once. Update this mistake in scripts/mutants/mistakes.mjs.`,
    );
    continue;
  }
  const began = Date.now();
  writeFileSync(
    target,
    good.replace(from, () => to),
  );
  const { result, why } = run(test);
  writeFileSync(target, good);
  const seconds = `${Math.round((Date.now() - began) / 1000)} s`;
  if (result === "fails") noticed.push(name);
  if (result === "fails") console.warn(`caught  ${name} (${seconds})\n        ${why}`);
  else
    complain(
      result === "passes"
        ? `MISSED  ${name}: the test "${test}" still passes. Make it check this, or it protects nothing.`
        : `ERROR   ${name}: ${result}`,
    );
}
// Without a mistake the same tests must pass, or "caught" means nothing
for (const test of holes
  ? []
  : new Set(
      wanted.map((m) =>
        m.test === "logic"
          ? "logic"
          : "(" +
            wanted
              .filter((w) => w.test !== "logic")
              .map((w) => w.test)
              .join("|") +
            ")",
      ),
    )) {
  const { result, why = "", which = "" } = run(test);
  if (result !== "passes") proven = false;
  if (result !== "passes")
    complain(
      `The tests fail without any mistake too, so this run proves nothing: ${result}\n        ${which}\n        ${why}`,
    );
}
// For `bun run health`. A part of the list may run alone, so what earlier runs did with the same code counts too.
const last = load("mistakes"),
  old = last?.print === code ? last : { noticed: [], tried: [] },
  now = wanted.map((m) => m.name);
const joined = (before, new_) =>
  MISTAKES.map((m) => m.name).filter((n) => (now.includes(n) ? new_ : before).includes(n));
const caught = joined(old.noticed, proven ? noticed : []),
  tried = joined(old.tried, proven ? now : []);
save("mistakes", { ...mistakes(caught.length, tried.length, MISTAKES.length), noticed: caught, tried }, code);
if (holes) process.exit(1);
console.warn(`All ${wanted.length} mistakes were caught, and the tests pass without them.`);
