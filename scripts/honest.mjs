/**
 * Are the checks themselves still honest? Run: bun run honest
 * It looks at every file for ways to switch a check off, and compares what the checks leave out, which rules are on and how
 * far each number may go with what the owner agreed to (scripts/honest/agreed.json). It stops when anything got weaker.
 * With --push, as before every push, it also stops at anything looser than on the published site that the owner has not agreed to.
 * `bun run honest --less` makes the agreement stricter when an exception is gone. It never makes it looser.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { cheatsIn, mayBeAgreed, sayCheat } from "./honest/cheats.mjs";
import { compare, stricter, withoutYes } from "./honest/compare.mjs";
import { settings } from "./honest/settings.mjs";

const AGREED = "scripts/honest/agreed.json";
const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1e8 });
const files = git("ls-files", "-co", "--exclude-standard")
  .split("\n")
  .filter((f) => f && existsSync(f))
  .sort();
const cheats = files
  .filter((f) => /\.(ts|tsx|mts|js|jsx|mjs|cjs|css)$/.test(f))
  .flatMap((f) => cheatsIn(f, readFileSync(f, "utf8")));
const agreed = JSON.parse(readFileSync(AGREED, "utf8")),
  now = await settings(files, cheats.filter(mayBeAgreed));

if (process.argv.includes("--less")) {
  const next = stricter(now, agreed);
  if (next) writeFileSync(AGREED, `${JSON.stringify(next, null, 1)}\n`);
  console.log(
    next
      ? "The agreement is as strict as the project now. Commit it."
      : "Something got weaker, so nothing was written. Run `bun run honest` to see it.",
  );
  process.exit(next ? 0 : 1);
}

/** Vercel builds from a copy that knows nothing of origin/main. There the push has already been checked. */
const knowsPublished = git("for-each-ref", "refs/remotes/origin/main") !== "";

/** What is looser than on the published site. null when that site is not known here, or does not have this check yet. */
function sincePublished() {
  if (!knowsPublished || !git("ls-tree", "--name-only", "origin/main", AGREED)) return null;
  const old = JSON.parse(git("show", `origin/main:${AGREED}`));
  return [
    ...agreed.exceptions.filter((one) => !old.exceptions.includes(one)).map((one) => `New exception: ${one}`),
    ...compare({ ...now, exceptions: [] }, old).weaker.map(({ what }) => what),
  ];
}

const { weaker, spare } = compare(now, agreed),
  best = stricter(now, agreed);
// An agreed kind is named by its comparison, so it is told only once
const said = [
  ...cheats.filter((c) => !mayBeAgreed(c)).map(sayCheat),
  ...weaker.map(({ what, why }) => {
    const cheat = cheats.find((c) => mayBeAgreed(c) && what.startsWith(`New exception: ${c.file}: ${c.name}`));
    return cheat
      ? sayCheat(cheat)
      : `${what}\n    Why: ${why}\n    Fix: Repair the cause and put this back. If it truly cannot be, show the owner this line and wait for their yes.`;
  }),
];
if (best && JSON.stringify(best) !== JSON.stringify(agreed))
  said.push(
    `The project is stricter now than what was agreed.${spare.map((s) => `\n    No longer needed: ${s}`).join("")}\n    Why: the room in between would let a mistake back in without a word.\n    Fix: run \`bun run honest --less\` and commit the file.`,
  );
const news = sincePublished() ?? [];
for (const one of news) console.log(`Looser than the published site, for the owner to see: ${one}`);
if (!knowsPublished) {
  console.log("Not compared with the published site: this copy does not know origin/main.");
  if (process.argv.includes("--push"))
    said.push(
      "The published site is not known here, so nobody can tell whether this push is looser.\n    Why: a push to main is on the real site at once.\n    Fix: run `git fetch origin`, then push again.",
    );
} else if (process.argv.includes("--push"))
  for (const one of withoutYes(news, git("log", "--format=%B", "origin/main..HEAD")))
    said.push(
      `The owner has not agreed to this yet: ${one}\n    Why: a push to main is on the real site at once, and nobody would look at this again.\n    Fix: Repair the cause and put it back. If it truly cannot be, show the owner this line and wait for their yes.`,
    );
if (said.length) {
  console.error(
    `${said.join("\n\n")}\n\nNot honest: ${said.length} to repair. A check is never switched off to make a number look good.`,
  );
  process.exit(1);
}
console.log(
  `Honest: no check was switched off. ${agreed.exceptions.length} agreed exceptions, ${Object.values(agreed.rules).reduce((n, r) => n + Object.keys(r).length, 0)} rules in ${Object.keys(agreed.rules).length} sorts of files.`,
);
