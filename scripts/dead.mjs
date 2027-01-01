/**
 * Finds code, styles and pictures that nobody uses: bun run dead
 * Knip follows the imports between files. The small readers in scripts/dead/ look at the rest.
 * Something must stay although nothing uses it? Add it to scripts/dead/exceptions.mjs, with the reason.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { EXCEPTIONS } from "./dead/exceptions.mjs";
import { deadInside } from "./dead/inside.mjs";
import { unusedPictures } from "./dead/pictures.mjs";
import { lineOf } from "./dead/read.mjs";
import { unusedStyles } from "./dead/styles.mjs";
import { lostNames } from "./dead/names.mjs";

const KNIP = "node_modules/knip/bin/knip.js";
const { stdout, stderr } = spawnSync(
  process.execPath,
  [
    KNIP,
    "--reporter",
    "json",
    "--no-exit-code",
    "--include",
    "files,exports,types,dependencies,unlisted,unresolved,binaries,duplicates,cycles",
  ],
  { encoding: "utf8", maxBuffer: 1e8 },
);
let knip;
try {
  knip = JSON.parse(stdout).issues;
} catch {
  console.error(
    `Knip could not read the project, so nothing was checked.\n${stderr || stdout}\n    Fix: run \`bun install\`, then try again.`,
  );
  process.exit(2);
}

const packageJson = readFileSync("package.json", "utf8");
/** One kind of finding from knip, as { file, line, name, what } */
const from = (...kinds) =>
  knip.flatMap((issue) =>
    kinds.flatMap(([kind, what]) =>
      (issue[kind] ?? []).map((one) => ({ file: issue.file, line: one.line ?? 1, name: one.name, what })),
    ),
  );
const inPackage = ({ name, what }) => ({
  file: "package.json",
  line: lineOf(packageJson, packageJson.indexOf(`"${name}"`)),
  name,
  what,
});
const circles = knip.flatMap((issue) =>
  (issue.cycles ?? []).map((c) => {
    const names = c.map((one) => one.name ?? one);
    return { file: issue.file, line: 1, name: names.join(" → "), what: "" };
  }),
);

const GROUPS = [
  { title: "Files nobody uses", fix: "Delete the file.", found: from(["files", ""]).map((f) => ({ ...f, name: "" })) },
  {
    title: "Functions and types nobody uses",
    fix: "Delete it. If its own file still uses it, only take away the word export.",
    found: from(
      ["exports", "no other file imports it"],
      ["types", "type, no other file imports it"],
      ["duplicates", "exported twice"],
    ),
  },
  {
    title: "Dead parts inside a file",
    fix: "Delete that part, or show it again if it was left out by mistake.",
    found: deadInside(),
  },
  {
    title: "Packages nobody uses",
    fix: "Run bun remove and the name.",
    found: from(["dependencies", ""], ["devDependencies", ""]).map(inPackage),
  },
  {
    title: "Packages and files that are used but missing",
    fix: "Run bun add and the name (with --dev for a tool), or correct the import.",
    found: from(
      ["unlisted", "not in package.json"],
      ["unresolved", "cannot be found"],
      ["binaries", "a program that is not in package.json"],
    ),
  },
  {
    title: "Style names and variables nobody uses",
    fix: "Delete it. If the name is put together in code, write it out in full there.",
    found: unusedStyles(),
  },
  { title: "Pictures nobody uses", fix: "Ask the owner first, then delete the picture.", found: unusedPictures() },
  {
    title: "Names in texts that lead nowhere",
    fix: "Write the name of today, or take the sentence away. People and agents follow it.",
    found: lostNames(),
  },
  { title: "Files that import each other in a circle", fix: "Move what both need into a third file.", found: circles },
];

const covers = (e, f) =>
  (e.where.endsWith("/") ? f.file.startsWith(e.where) : f.file === e.where) && (!e.name || e.name === f.name);
const all = GROUPS.flatMap((g) => g.found);
const old = EXCEPTIONS.filter((e) => !all.some((f) => covers(e, f))).map((e) => ({
  file: "scripts/dead/exceptions.mjs",
  line: 1,
  name: e.name ?? e.where,
  what: "leaves nothing out any more",
}));
const groups = [...GROUPS, { title: "Exceptions that are no longer needed", fix: "Delete that line.", found: old }]
  .map((g) => ({ ...g, found: g.found.filter((f) => !EXCEPTIONS.some((e) => covers(e, f))) }))
  .filter((g) => g.found.length);
const count = groups.reduce((n, g) => n + g.found.length, 0),
  left = all.filter((f) => EXCEPTIONS.some((e) => covers(e, f))).length;

console.log(
  count
    ? `Dead code: ${count} ${count === 1 ? "thing" : "things"} to clean up.`
    : `Clean: no dead code found. (${left} known ${left === 1 ? "exception" : "exceptions"}, each with its reason in scripts/dead/exceptions.mjs)`,
);
for (const { title, fix, found } of groups) {
  console.log(`\n${title} (${found.length})`);
  for (const { file, line, name, what } of found)
    console.log(`  ${file}:${line}${name ? `  ${name}` : ""}${what ? `  (${what})` : ""}`);
  console.log(`  What to do: ${fix}`);
}
if (count)
  console.log("\nWhy it matters: the next person, or agent, copies what they find and believes it does something.");
console.log(
  '\nWhat this cannot see: a condition that depends on data or on the visitor, a field of an object that nobody reads,\nand two class names that exist but never meet, as in ".card .old-title". Look at those by hand.',
);
process.exit(count ? 1 : 0);
