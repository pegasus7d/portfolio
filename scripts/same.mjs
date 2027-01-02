/**
 * Does a change that should not be seen really change nothing? This builds an older state and your files as they are now,
 * and compares how every element looks and where every word stands.
 *
 * bun run same main                    the usual setting, a computer with a mouse, on every page
 * bun run same main --all              also phones, low windows, more contrast, print and the 3D world
 * bun run same main sea /blog          only these settings and pages, by a part of their name
 * bun run same main --spoil "h2 { color: red }"     spoils your side on purpose, to see that the tool is awake
 *
 * By hand, never in the gate. It waits for its own turn with `busy`, so do not put `busy run` in front of it.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { copyProject, shortFolder } from "./copy.mjs";
import { tell } from "./same/report.mjs";
import { SETTINGS } from "./same/visit.mjs";

const stop = (...lines) => {
  console.error(lines.join("\n"));
  process.exit(1);
};
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1e9 }).trim();
const [ref, ...rest] = process.argv.slice(2);
// The second half is a command of its own, so that it can ask for its own place
if (ref === "--tell") await tell(JSON.parse(rest[0]));
if (!ref || ref.startsWith("-"))
  stop("Compare with what?", "    Fix: name a branch or a commit, such as bun run same main");
const spoilAt = rest.indexOf("--spoil"),
  spoil = spoilAt < 0 ? undefined : rest.splice(spoilAt, 2)[1],
  all = rest.includes("--all"),
  asked = rest.filter((word) => !word.startsWith("--"));
const commit = git("rev-parse", "--short", `${ref}^{commit}`);

const slugs = (kind) =>
  readdirSync(`content/${kind}`)
    .filter((f) => f.endsWith(".md"))
    .map((f) => `/${kind}/${f.slice(0, -3)}`);
const PAGES = ["/", "/blog", "/nothing-here", ...slugs("projects"), ...slugs("blog")];
const ways = asked.filter((word) => word.startsWith("/")),
  kinds = asked.filter((word) => !word.startsWith("/"));
const settings = SETTINGS.filter((s, i) => (kinds.length ? kinds.some((k) => s.name.includes(k)) : all || i === 0)),
  pages = PAGES.filter((p) => !ways.length || ways.includes(p));
// Only the home page has the 3D world
const visits = settings.flatMap((s) => pages.filter((p) => !s.sea || p === "/").map((p) => [s, p]));
if (!visits.length)
  stop(
    "Nothing to compare: no page or setting has this name.",
    `    Settings: ${SETTINGS.map((s) => s.name).join(", ")}`,
    `    Pages: ${PAGES.join(" ")}`,
  );

/** `busy` is the list the agents on this computer share. Each step waits for its own place, and gives it back at once. */
const shared = spawnSync("sh", ["-c", "command -v busy"]).status === 0;
const inTurn = (place, command, args, options) =>
  spawnSync(...(shared ? ["busy", ["run", place, "--", command, ...args]] : [command, args]), {
    stdio: "inherit",
    ...options,
  });

/** Two builds of one machine, one after the other: together they would fill its memory */
function build(folder, what) {
  const { status, stdout, stderr } = inTurn("build", "node_modules/.bin/next", ["build"], {
    cwd: folder,
    encoding: "utf8",
    stdio: "pipe",
  });
  if (status !== 0) stop(`${what} could not be built, so nothing was compared.`, (stdout + stderr).slice(-1500));
  console.warn(`Built ${what}`);
}
const older = shortFolder("older"),
  now = shortFolder("now");
if (git("diff", "--name-only", commit, "--", "bun.lock"))
  stop(
    `${commit} has other packages than your folder, and this tool builds both with yours.`,
    "    Fix: compare with a commit after the packages changed.",
  );
copyProject(older, ["node_modules"]);
const unpacked = spawnSync("tar", ["-x", "-C", older], {
  input: execFileSync("git", ["archive", commit], { maxBuffer: 1e9 }),
});
if (unpacked.status !== 0) stop(`The files of ${commit} could not be unpacked, so nothing was compared.`);
copyProject(now);
build(older, commit);
build(now, "your files");

const { status } = inTurn("browser", "node", [
  "scripts/same.mjs",
  "--tell",
  JSON.stringify({ folders: [older, now], commit, visits, spoil }),
]);
process.exit(status ?? 1);
