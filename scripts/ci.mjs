/**
 * Every check, in the right order, on this computer. Run: bun run ci
 * Stops at the first failure and shows what that check said. `git push` runs this too (.githooks/pre-push).
 */
import { spawn } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { cpus, loadavg } from "node:os";
import { freePort } from "./health/port.mjs";
import { BROKEN, GOOD, LOOK, slowest, tests } from "./health/read.mjs";
import { print, save } from "./health/saved.mjs";

const { packageManager } = JSON.parse(readFileSync("package.json", "utf8"));
/** Where the tests and the build write down which lines ran, for `coverage` at the end */
const RAN = "node_modules/.cache/ran";
/** Checks on one line run side by side, never more than two: other work goes on at the same time on this computer. */
const STEPS = [
  ["install --frozen-lockfile"],
  // `check` and `next build` are the two halves of `bun run build`
  ["run check", "run lint:proof"],
  ["run next build"],
  // The server and the browser must make the same page. React only says so on the development server.
  // Not beside `check` or the build: they read the types that this server writes
  ["run test:dev --forbid-only", `run test --coverage --coverage-reporter=lcov --coverage-dir=${RAN}`],
  // A forgotten test.only would skip all the other tests without a word
  ["run test:e2e --forbid-only"],
  // May not fall. See scripts/health/coverage.mjs
  ["run coverage"],
];
rmSync(RAN, { recursive: true, force: true });

// BUILT: test the build made here instead of making a second one
// COVERAGE: also write down which lines ran
const env = {
  ...process.env,
  CI: "1",
  COVERAGE: "1",
  HEALTH_PRINT: print(),
  BUILT: "1",
  NEXT_TELEMETRY_DISABLED: "1",
  PORT: String(await freePort()),
};
delete env.PWDEBUG; // It would open a browser window

/** Before the checks make work themselves: is the computer free? */
const quiet = loadavg()[0] < cpus().length / 2;
const running = new Set(),
  began = Date.now();
const seconds = (since) => `${((Date.now() - since) / 1000).toFixed(1)} s`;
let stopped = "";
const stop = (why) => {
  stopped ||= why;
  // Each check has its own process group, so its helpers stop with it
  for (const child of running)
    try {
      process.kill(-child.pid, "SIGINT");
    } catch {
      /* already gone */
    }
};
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => stop("Stopped by you."));

const run = (args) =>
  new Promise((done) => {
    const name = args.replace("run ", "").split(" ")[0],
      start = Date.now();
    let said = "";
    const child = spawn("bun", args.split(" "), {
      env: name === "next" ? { ...env, NODE_V8_COVERAGE: RAN } : env,
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    running.add(child);
    child.stdout.on("data", (text) => {
      said += text;
    });
    child.stderr.on("data", (text) => {
      said += text;
    });
    child.on("error", (error) => {
      said += error.message;
    });
    child.on("close", (code) => {
      running.delete(child);
      // `bun run health` shows the last result of the slow checks
      if (!stopped && name === "test:e2e")
        save("browser", { ...tests(code === 0, said, "bun run test:e2e"), slowest: slowest(said) }, env.HEALTH_PRINT);
      if (!stopped && name === "test:dev" && code)
        save(
          "browser",
          {
            word: BROKEN,
            says: "the server and the browser do not make the same page",
            fix: "Run `bun run test:dev`. React names the part and shows both versions.",
            numbers: {},
          },
          env.HEALTH_PRINT,
        );
      if (!stopped && name === "next" && code)
        save(
          "browser",
          {
            word: BROKEN,
            says: "the site could not be built",
            fix: "Run `bun run build` and read the first message.",
            numbers: {},
          },
          env.HEALTH_PRINT,
        );
      if (code === 0)
        console.log(
          [`ok    ${name}  ${seconds(start)}`, ...(said.match(/^Looser than the published site.*$/gm) ?? [])].join(
            "\n",
          ),
        );
      else if (!stopped) {
        console.error(`\n${said.trim()}\n\nFAIL  ${name}  ${seconds(start)}`);
        stop(
          `Stopped: "${name}" failed, so the checks after it did not run.\n    Fix: read the message above, repair it, then run \`bun ${args}\` alone until it passes.`,
        );
      }
      done();
    });
  });

const bun = process.versions.bun ?? process.env.npm_config_user_agent?.match(/bun\/(\S+)/)?.[1];
if (bun && packageManager !== `bun@${bun}`)
  stop(
    `Stopped: this is bun ${bun}, but package.json asks for ${packageManager}.\n    Why: another version can install or build something else.\n    Fix: install that version, or test with yours and change the line in package.json.`,
  );

for (const step of STEPS) if (!stopped) await Promise.all(step.map(run));
if (stopped) {
  console.error(stopped);
  process.exit(1);
}
console.log(`Everything passed in ${seconds(began)}.`);
// On a computer that is busy with other work a long time says nothing about the tests
const { gateSeconds } = JSON.parse(readFileSync("scripts/health/limits.json", "utf8")),
  took = Math.round((Date.now() - began) / 1000);
save(
  "gate",
  {
    word: took > gateSeconds ? LOOK : GOOD,
    says: `${took} s${quiet ? "" : " on a busy computer"}, the most is ${gateSeconds} s`,
    fix: "Make the slowest tests quicker, or turn them into quick tests in tests/logic.",
    numbers: { seconds: took },
  },
  env.HEALTH_PRINT,
);
if (took > gateSeconds && quiet) {
  console.error(
    `Stopped: the checks took ${took} seconds, and the most is ${gateSeconds}.\n    Why: checks that take too long are skipped one day.\n    Fix: make the slowest tests quicker, or turn them into quick tests in tests/logic. \`bun run health\` names the ten slowest.`,
  );
  process.exit(1);
}
