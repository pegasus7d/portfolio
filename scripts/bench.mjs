/**
 * Measures how fast the built site is for a visitor, and writes docs/SPEED.md: bun run bench
 * With another version beside it, in turns:   bun run bench --old <folder of a built version>
 * Two built folders, while you go on here:   bun run bench --old <folder> --new <folder>
 * Only some of it:                            bun run bench --only "scroll|trip"
 * What only counts things, beside other work: bun run bench --beside
 * Time is only measured in quiet moments, and a disturbed run does not count. A stopped measurement goes on where it was.
 */
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { counts, keep, PLAN, runs } from "./bench/plan.mjs";
import { quiet, watch } from "./bench/quiet.mjs";
import { write } from "./bench/write.mjs";

const option = (name, other) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? other : process.argv[i + 1];
};
const beside = process.argv.includes("--beside"),
  PORT = Number(process.env.PORT ?? 3920),
  only = new RegExp(option("only", "")),
  patience = Number(option("wait", 30)) * 60_000;
const old = option("old"),
  sides = [
    ...(old ? [{ name: "old", folder: path.resolve(old) }] : []),
    { name: "new", folder: path.resolve(option("new", ".")) },
  ];
for (const side of sides) {
  if (!existsSync(path.join(side.folder, ".next/BUILD_ID"))) {
    console.error(`${side.folder} is not built. Run \`bun run build\` there first, without COVERAGE.`);
    process.exit(1);
  }
  // Two builds of one commit are the same site, but a changed file is not that commit any more
  const git = (...args) => execFileSync("git", ["-C", side.folder, ...args], { encoding: "utf8" }).trim();
  side.commit = option(`${side.name}-commit`, git("rev-parse", "--short", "HEAD"));
}

// Written like this, the search for dead code sees that the file is used
const VISIT = fileURLToPath(import.meta.resolve("./bench/visit.mjs"));
const wait = (ms) => new Promise((done) => setTimeout(done, ms)),
  url = `http://localhost:${PORT}`,
  busy = spawnSync("which", ["busy"]).status === 0;
const answers = (address) =>
  fetch(address).then(
    (r) => r.ok,
    () => false,
  );
async function visit({ job, options }, { folder }) {
  if (await answers(url)) throw new Error(`Something else already answers on port ${PORT}. Stop it, or set PORT.`);
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
      cwd: folder,
      stdio: "ignore",
    }),
    stopped = new Promise((done) => {
      server.once("exit", done);
    });
  try {
    for (let tries = 0; !(await answers(url)); tries++) {
      if (tries > 100) throw new Error(`${folder} did not start`);
      await wait(100);
    }
    // The server has read each page once, as on Vercel, where the pages lie ready
    await Promise.all(
      ["/", "/blog", "/projects/cimba", "/blog/building-intentflow"].map((page) => answers(url + page)),
    );
    const program = [process.execPath, VISIT, url, job, JSON.stringify(options)],
      all = busy ? ["busy", "run", "browser", "--", ...program] : program;
    const child = spawn(all[0], all.slice(1), { stdio: ["ignore", "pipe", "pipe"] });
    let said = "",
      failed = "";
    child.stdout.on("data", (text) => {
      said += text;
    });
    child.stderr.on("data", (text) => {
      failed += text;
    });
    const code = await new Promise((done) => {
      child.once("close", done);
    });
    return code === 0 ? { result: JSON.parse(said) } : { failed: failed.slice(-600) };
  } finally {
    server.kill();
    await stopped;
  }
}

const plan = PLAN.filter((p) => only.test(p.key) && !(beside && p.quiet)),
  most = Math.max(...plan.map((p) => p.times)),
  good = (side, key) => runs().filter((r) => r.commit === side.commit && r.key === key && counts(r)).length;
let gaveUp = false;
for (let round = 1; round <= most && !gaveUp; round++)
  for (const task of plan.filter((p) => p.times >= round)) {
    if (gaveUp) break;
    // The one that went first goes second in the next round, so a warm or tired computer favours nobody
    for (const side of round % 2 ? sides : sides.toReversed())
      for (let tries = 0; good(side, task.key) < round && tries < 6 && !gaveUp; tries++) {
        if (task.quiet && !(await quiet(Date.now() + patience))) {
          console.log(
            `It was never quiet for ${patience / 60_000} minutes. Run the same command again later: it goes on here.`,
          );
          gaveUp = true;
          break;
        }
        const eye = watch(),
          at = Date.now(),
          done = await visit(task, side),
          disturbed = eye.end();
        keep({
          side: side.name,
          commit: side.commit,
          key: task.key,
          at,
          seconds: Math.round((Date.now() - at) / 1000),
          disturbed,
          ...done,
        });
        console.log(
          `${new Date(at).toTimeString().slice(0, 8)} round ${round} ${side.name} ${task.key}: ${done.failed ? `failed: ${done.failed.split("\n").find((l) => l.trim())}` : task.quiet && disturbed.length ? `does not count (${disturbed})` : done.result.wrong.length ? `errors: ${done.result.wrong[0]}` : "good"}`,
        );
      }
  }
if (gaveUp) process.exit(1);
if (!option("only")) write(sides.find((s) => s.name === "old")?.commit, sides.at(-1).commit);
