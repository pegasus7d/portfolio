/**
 * Is everything fine? One line for each check, and the same as a page: bun run health
 * It runs the quick checks now, and reads the last saved result of the slow ones. To run everything: bun run health --full
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { page } from "./health/page.mjs";
import { BROKEN, dead, GOOD, LOOK, measured, packages, rules, tests, twice, types, verdict } from "./health/read.mjs";
import { DIR, load, print, save } from "./health/saved.mjs";

/** `catches` is one sentence for someone who sees this for the first time */
const CHECKS = [
  {
    name: "types",
    title: "Types",
    catches: "A part that gets the wrong kind of thing, like a word where a number belongs.",
  },
  {
    name: "rules",
    title: "Rules",
    catches: "Mistakes that happened here before. Every rule is tried on the broken code it comes from.",
  },
  {
    name: "tests",
    title: "Quick tests",
    catches: "Wrong results in the logic: ships, dates, content files and problem reports.",
  },
  {
    name: "browser",
    title: "Browser tests",
    catches: "Something a visitor would notice. A real browser opens every page and uses it.",
    slow: true,
  },
  {
    name: "gate",
    title: "Time before a push",
    catches: "Checks that take so long that somebody skips them one day.",
    slow: true,
  },
  { name: "coverage", title: "Coverage", catches: "Parts of the site that no test ever runs.", slow: true },
  {
    name: "mistakes",
    title: "Mistakes on purpose",
    catches: "Tests that run but would not notice. It breaks the code and waits for a test to complain.",
    slow: true,
  },
  { name: "dead", title: "Dead code", catches: "Code, styles and pictures that nobody uses any more." },
  {
    name: "twice",
    title: "Written twice",
    catches: "The same function, or the same block of code or style, in two places instead of one that is shared.",
  },
  { name: "packages", title: "Packages", catches: "Code from others with a known security problem." },
  {
    name: "home",
    title: "Home page speed",
    catches: "A page that got heavy or slow, measured like a slow phone.",
    slow: true,
  },
  {
    name: "bench",
    title: "Speed in numbers",
    catches: "Speed numbers that are too old to believe. They are in docs/SPEED.md: loading, frames, presses, memory.",
  },
];

const run = (command, ...args) =>
  new Promise((done) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let said = "",
      out = "";
    child.stdout.on("data", (text) => {
      said += text;
      out += text;
    });
    child.stderr.on("data", (text) => {
      said += text;
    });
    child.on("error", (error) => done({ ok: false, said: error.message, out }));
    child.on("close", (code) => done({ ok: code === 0, said, out }));
  });

if (process.argv.includes("--full")) {
  // `busy` is the list the agents on this computer share. With it, this waits for its turn.
  const busy = spawnSync("which", ["busy"]).status === 0,
    env = { ...process.env, HEALTH_PRINT: print() };
  const turn = (kinds, command) => {
    const all = [...(busy ? kinds.flatMap((k) => ["busy", "run", k, "--"]) : []), ...command];
    return spawnSync(all[0], all.slice(1), { stdio: "inherit", env }).status === 0;
  };
  console.log("Running every check. This takes about five minutes.\n");
  const fine = turn(["build", "browser:3"], ["bun", "run", "--silent", "ci"]);
  if (fine) {
    turn(["browser"], ["bun", "run", "--silent", "speed"]);
    turn(["build", "browser:3"], ["bun", "run", "--silent", "test:mutants"]);
  } else console.log("\nThe mistakes on purpose and the speed did not run, because a check before them failed.");
  console.log("");
}

const now = print();
await Promise.all([
  run("node_modules/.bin/tsc", "--noEmit").then(({ ok, said }) => save("types", types(ok, said), now)),
  Promise.all([
    run("node_modules/.bin/eslint", "--max-warnings", "0"),
    run("node", "eslint-rules/history.test.mjs"),
  ]).then(([all, proofs]) => save("rules", rules(all.ok, all.said, proofs.ok), now)),
  run("bun", "test", "tests/logic").then(({ ok, said }) => save("tests", tests(ok, said, "bun run test"), now)),
  run("node", "scripts/dead.mjs").then(({ ok, said }) => save("dead", dead(ok, said), now)),
  run("node", "scripts/twice.mjs").then(({ ok, said }) => save("twice", twice(ok, said), now)),
  // This one asks the internet. Without an answer, the last one stays.
  run("bun", "audit", "--json").then(({ out }) => {
    const found = packages(out);
    if (found) save("packages", found, now);
  }),
]);

const notYet = (slow) => ({
  word: LOOK,
  says: "no result yet",
  fix: slow ? "Run `bun run health --full`. It takes about five minutes." : "It needs the internet. Try again later.",
  runs: [],
});
/** Not a check that runs here: the numbers are in git, so everyone sees the same age */
function speedNumbers() {
  const text = readFileSync("docs/SPEED.md", "utf8"),
    commit = text.match(/at commit (\w+)/)?.[1] ?? "HEAD";
  const since = spawnSync(
    "git",
    ["rev-list", "--count", `${commit}..HEAD`, "--", "app", "components", "content", "hooks", "lib", "public"],
    { encoding: "utf8" },
  );
  return measured(text, since.stdout.trim() || "unknown");
}
const checks = CHECKS.map((c) => {
  const last = c.name === "bench" ? speedNumbers() : load(c.name);
  return { ...c, ...(last ?? notYet(c.slow)), old: Boolean(last?.print && last.print !== now) };
});
const first = verdict(checks);

function age({ at, old }) {
  if (!at) return "";
  const minutes = Math.floor((Date.now() - at) / 60_000),
    hours = Math.round(minutes / 60),
    days = Math.round(hours / 24);
  const ago =
    minutes < 1 ? "just now" : minutes < 60 ? `${minutes} min ago` : hours < 48 ? `${hours} h ago` : `${days} days ago`;
  return old ? `${ago}, before your last change` : ago;
}
for (const c of checks) c.age = age(c);

const colour = { [GOOD]: 32, [LOOK]: 33, [BROKEN]: 31 },
  paint = (word, text = word) => (process.stdout.isTTY ? `\u001b[${colour[word]}m${text}\u001b[0m` : text);
console.log(`${paint(first.word, first.says)}\n`);
for (const c of checks) {
  console.log(`  ${paint(c.word, c.word.padEnd(12))}  ${c.title.padEnd(19)}  ${c.says}${c.age && `  (${c.age})`}`);
  if (c.word !== GOOD) console.log(`${" ".repeat(16)}What to do: ${c.fix}`);
}

const slow = load("browser")?.slowest ?? [];
if (slow.length)
  console.log(
    `\nThe ten slowest tests:\n${slow.map(({ name, seconds }) => `  ${seconds.toFixed(1).padStart(5)} s  ${name}`).join("\n")}`,
  );

const file = path.join(DIR, "index.html");
mkdirSync(DIR, { recursive: true });
writeFileSync(file, page({ first, checks }));
console.log(`\nWith a map of what the tests reach, for your browser:\n  ${pathToFileURL(file)}`);
process.exit(first.word === BROKEN ? 1 : 0);
