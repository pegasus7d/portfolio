import { afterAll, expect, test } from "bun:test";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/** A small project with the real hook. Its bun, node and busy only write down what they were asked. */
const site = mkdtempSync(path.join(tmpdir(), "portfolio-push-")),
  tools = path.join(site, ".git/tools"),
  green = path.join(site, ".git/health/green-commit");
const env = {
  NODE_ENV: "test" as const,
  PATH: `${tools}:/usr/bin:/bin`,
  HOME: site,
  GIT_CONFIG_NOSYSTEM: "1",
};
const git = (...args: string[]) =>
  execFileSync("git", ["-c", "user.name=a", "-c", "user.email=a@example.com", ...args], {
    cwd: site,
    env,
    encoding: "utf8",
  }).trim();
const commit = () => {
  git("commit", "--quiet", "--allow-empty", "-m", "One more");
  return git("rev-parse", "HEAD");
};

git("init", "--quiet");
cpSync(".githooks", path.join(site, ".githooks"), { recursive: true });
git("add", ".");
for (const folder of [tools, path.dirname(green)]) mkdirSync(folder, { recursive: true });
const says = '#!/bin/sh\necho "$(basename "$0") $*" >> "$ASKED"\n';
for (const [name, then] of Object.entries({
  bun: '[ "$*" != "$FAILS" ]',
  node: "",
  busy: 'while [ "$1" != -- ]; do shift; done; shift; "$@"',
})) {
  writeFileSync(path.join(tools, name), `${says}${then}\n`);
  chmodSync(path.join(tools, name), 0o755);
}
afterAll(() => rmSync(site, { recursive: true, force: true }));

let pushes = 0;
/**
 * Pushes these commits, and gives back what ran. Always one push after another: each makes a worktree for a moment, and when
 * two do that at once in one repository, git sometimes stops with "failed to read .git/worktrees/site1/commondir".
 */
function push(commits: string[], fails = "nothing") {
  const asked = path.join(site, `.git/asked-${pushes++}`);
  const { status, stdout } = spawnSync("sh", [".githooks/pre-push"], {
    cwd: site,
    env: { ...env, ASKED: asked, FAILS: fails },
    input: commits.map((one) => `refs/heads/main ${one} refs/heads/main ${"0".repeat(40)}\n`).join(""),
    encoding: "utf8",
  });
  const all = readFileSync(asked, "utf8"),
    ran = all.split("\n").filter((line) => /^(bun|node) /.test(line));
  return { status, stdout, ran, places: all.match(/busy run (\S+)/)?.[1] };
}
const ALL = ["bun run --silent ci", "node scripts/honest.mjs --push"];
const SHORT = [
  "bun install --frozen-lockfile",
  "bun run check",
  "bun run lint:proof",
  "bun x next build",
  "node scripts/honest.mjs --push",
];

test("a commit that just passed everything does not run its tests again", () => {
  const one = commit();
  writeFileSync(green, `${one}\n`);
  const { status, stdout, ran, places } = push([one]);
  expect({ status, ran, places }).toEqual({ status: 0, ran: SHORT, places: "build+check" });
  expect(stdout).toContain("passed on exactly this commit");
});

test("the short way still stops a push when one of its checks fails", () => {
  const one = commit();
  writeFileSync(green, one);
  for (const check of SHORT.slice(0, 4)) {
    const { status, ran } = push([one], check.replace("bun ", ""));
    expect({ status, last: ran.at(-1) }).toEqual({ status: 1, last: check });
  }
});

test("everything runs without a note, and for a commit that is not exactly the one in it", () => {
  rmSync(green, { force: true });
  const old = commit();
  expect(push([old])).toMatchObject({ status: 0, ran: ALL, places: "build+check:2+browser:3" });
  writeFileSync(green, old);
  expect(push([commit()]).ran).toEqual(ALL);
});

test("everything runs when the note is older than 24 hours", () => {
  const one = commit(),
    hoursAgo = (n: number) => new Date(Date.now() - n * 3_600_000);
  writeFileSync(green, one);
  utimesSync(green, hoursAgo(23), hoursAgo(23));
  expect(push([one]).ran).toEqual(SHORT);
  utimesSync(green, hoursAgo(25), hoursAgo(25));
  expect(push([one]).ran).toEqual(ALL);
});

test("of two commits only the one that passed goes the short way", () => {
  const [a, b] = [commit(), commit()];
  writeFileSync(green, a);
  expect(push([a, b]).ran.toSorted()).toEqual([...SHORT, ...ALL].toSorted());
});
