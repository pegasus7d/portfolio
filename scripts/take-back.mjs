/**
 * Takes one commit back and keeps everything after it: node scripts/take-back.mjs <commit>
 * The style files have several rules on one line, so "git revert" trips over later changes on the same
 * line. This compares word by word instead. It changes the files and commits nothing.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1e8 });
const commit = process.argv[2];
if (!commit) {
  console.error("Name the commit to take back: node scripts/take-back.mjs <commit>");
  process.exit(1);
}
if (git("status", "--porcelain").trim()) {
  console.error("Commit your own changes first, so nothing of yours is lost.");
  process.exit(1);
}

const END = "\u0001\n";
const split = (text) => text.replace(/[\s;:{}(),"`]/g, (c) => c + END),
  join = (text) => text.replaceAll(END, "");
const box = mkdtempSync(path.join(tmpdir(), "take-back-"));
let left = 0;
for (const line of git("diff", "--name-status", "--no-renames", `${commit}^`, commit).trim().split("\n")) {
  const [kind, file] = line.split("\t");
  if (kind !== "M" || !existsSync(file)) {
    console.log(`by hand   ${file} (this commit ${kind === "A" ? "added" : "removed"} it, or it is gone)`);
    left++;
    continue;
  }
  const [now, after, before] = [
    readFileSync(file, "utf8"),
    git("show", `${commit}:${file}`),
    git("show", `${commit}^:${file}`),
  ].map((text, i) => {
    const at = path.join(box, String(i));
    writeFileSync(at, split(text));
    return at;
  });
  const merged = spawnSync("git", ["merge-file", "-p", now, after, before], { encoding: "utf8", maxBuffer: 1e8 });
  if (merged.status !== 0) {
    console.log(`by hand   ${file} (${merged.status} places changed again later)`);
    left++;
    continue;
  }
  writeFileSync(file, join(merged.stdout));
  console.log(`taken back ${file}`);
}
rmSync(box, { recursive: true });
console.log(
  left ? `${left} files are left as they were. Look at them yourself.` : "Done. Look at the result with git diff.",
);
process.exit(left ? 1 : 0);
