/**
 * Every check, in the right order, on this computer. Run: bun run ci
 * Stops at the first failure and shows what that check said. `git push` runs this too (.githooks/pre-push).
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";

const { scripts, packageManager } = JSON.parse(readFileSync("package.json", "utf8"));
/** Still being written. Empty this list once both are on main: from then on a missing one is a mistake. */
const MAY_BE_MISSING = ["test", "test:e2e"];
/** Checks on one line run side by side. A build writes files that the types check reads, so it waits. */
const STEPS = [
  ["install --frozen-lockfile"],
  ["run check", "run lint:proof", "run test"],
  ["run build"],
  ["run test:e2e"],
];

/** A port nobody uses, so the browser tests never look at another server */
const freePort = () => new Promise((done, fail) => {
  const server = createServer().once("error", fail).listen(0, () => { const { port } = server.address(); server.close(() => done(port)); });
});

// BUILT: test the build made here instead of making a second one
const env = { ...process.env, CI: "1", BUILT: "1", NEXT_TELEMETRY_DISABLED: "1", PORT: String(await freePort()) };
delete env.PWDEBUG; // It would open a browser window

const running = new Set(), began = Date.now();
const seconds = (since) => `${((Date.now() - since) / 1000).toFixed(1)} s`;
let stopped = "";
const stop = (why) => {
  stopped ||= why;
  // Each check has its own process group, so its helpers stop with it
  for (const child of running) try { process.kill(-child.pid, "SIGINT"); } catch { /* already gone */ }
};
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => stop("Stopped by you."));

const run = (args) => new Promise((done) => {
  const name = args.replace("run ", ""), start = Date.now();
  if (args.startsWith("run ") && MAY_BE_MISSING.includes(name) && !scripts[name]) {
    console.log(`skip  ${name}: package.json has no "${name}" script yet, so nothing was tested here`);
    return done();
  }
  let said = "";
  const child = spawn("bun", args.split(" "), { env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
  running.add(child);
  child.stdout.on("data", (text) => { said += text; });
  child.stderr.on("data", (text) => { said += text; });
  child.on("error", (error) => { said += error.message; });
  child.on("close", (code) => {
    running.delete(child);
    if (code === 0) console.log(`ok    ${name}  ${seconds(start)}`);
    else if (!stopped) {
      console.error(`\n${said.trim()}\n\nFAIL  ${name}  ${seconds(start)}`);
      stop(`Stopped: "${name}" failed, so the checks after it did not run.\n    Fix: read the message above, repair it, then run \`bun ${args}\` alone until it passes.`);
    }
    done();
  });
});

const bun = process.versions.bun ?? process.env.npm_config_user_agent?.match(/bun\/(\S+)/)?.[1];
if (bun && packageManager !== `bun@${bun}`) stop(`Stopped: this is bun ${bun}, but package.json asks for ${packageManager}.\n    Why: another version can install or build something else.\n    Fix: install that version, or test with yours and change the line in package.json.`);

for (const step of STEPS) if (!stopped) await Promise.all(step.map(run));
if (stopped) { console.error(stopped); process.exit(1); }
console.log(`Everything passed in ${seconds(began)}.`);
