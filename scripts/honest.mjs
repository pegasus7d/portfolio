/**
 * Are the checks themselves still honest? Run: bun run honest
 * It looks at every file for ways to switch a check off, and compares what the checks leave out, which rules are on and how
 * far each number may go with what the owner agreed to (scripts/honest/agreed.json). It stops when anything got weaker.
 * `bun run honest --less` makes the agreement stricter when an exception is gone. It never makes it looser.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { cheatsIn, mayBeAgreed, sayCheat } from "./honest/cheats.mjs";
import { compare, stricter } from "./honest/compare.mjs";
import { settings } from "./honest/settings.mjs";

const AGREED = "scripts/honest/agreed.json";
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1e8 });
const files = git("ls-files", "-co", "--exclude-standard").split("\n").filter((f) => f && existsSync(f)).sort();
const cheats = files.filter((f) => /\.(ts|tsx|mts|js|jsx|mjs|cjs|css)$/.test(f)).flatMap((f) => cheatsIn(f, readFileSync(f, "utf8")));
const agreed = JSON.parse(readFileSync(AGREED, "utf8")), now = await settings(files, cheats.filter(mayBeAgreed));

if (process.argv.includes("--less")) {
  const next = stricter(now, agreed);
  if (next) writeFileSync(AGREED, `${JSON.stringify(next, null, 1)}\n`);
  console.log(next ? "The agreement is as strict as the project now. Commit it." : "Something got weaker, so nothing was written. Run `bun run honest` to see it.");
  process.exit(next ? 0 : 1);
}

/** What was let in since main, so that the owner sees it before it is published. Empty when git does not know main here. */
function sinceMain() {
  try {
    const old = JSON.parse(git("show", `main:${AGREED}`));
    return [...agreed.exceptions.filter((one) => !old.exceptions.includes(one)), ...compare({ ...now, exceptions: [] }, old).weaker.map(({ what }) => what)];
  } catch { return []; }
}

const { weaker, spare } = compare(now, agreed), best = stricter(now, agreed);
// An agreed kind is named by its comparison, so it is told only once
const said = [...cheats.filter((c) => !mayBeAgreed(c)).map(sayCheat), ...weaker.map(({ what, why }) => {
  const cheat = cheats.find((c) => mayBeAgreed(c) && what.startsWith(`New exception: ${c.file}: ${c.name}`));
  return cheat ? sayCheat(cheat) : `${what}\n    Why: ${why}\n    Fix: Repair the cause and put this back. If it truly cannot be, show the owner this line and wait for their yes.`;
})];
if (best && JSON.stringify(best) !== JSON.stringify(agreed)) said.push(`The project is stricter now than what was agreed.${spare.map((s) => `\n    No longer needed: ${s}`).join("")}\n    Why: the room in between would let a mistake back in without a word.\n    Fix: run \`bun run honest --less\` and commit the file.`);
for (const one of sinceMain()) console.log(`New since main, for the owner to see: ${one}`);
if (said.length) { console.error(`${said.join("\n\n")}\n\nNot honest: ${said.length} to repair. A check is never switched off to make a number look good.`); process.exit(1); }
console.log(`Honest: no check was switched off. ${agreed.exceptions.length} agreed exceptions, ${Object.values(agreed.rules).reduce((n, r) => n + Object.keys(r).length, 0)} rules in ${Object.keys(agreed.rules).length} sorts of files.`);
