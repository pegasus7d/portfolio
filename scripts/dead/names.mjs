/** Names of files and commands in comments, messages and guides that lead nowhere. Somebody follows them, and finds nothing. */
import { existsSync, globSync, readFileSync } from "node:fs";
import { lineOf } from "./read.mjs";

/** Written for the record, and says so at its top */
const RECORD = /^> This is the first plan, kept for the record/m;
const FILE =
  /(?<![\w./@-])(?:app|components|lib|hooks|scripts|tests|eslint-rules|docs|content|public)\/[\w./[\]-]*\.(?:tsx?|mjs|css|md|json|svg|webp|mp4|pdf|ico|png)\b/g;
const COMMAND = /\bbun run ([a-z][\w:-]*)/g;

export function lostNames(
  texts = globSync([
    "{app,components,hooks,lib,scripts,tests,eslint-rules}/**/*.{ts,tsx,mjs,css}",
    "*.{md,ts,mjs}",
    "docs/*.md",
    ".githooks/*",
  ]).map((file) => ({ file, text: readFileSync(file, "utf8") })),
  scripts = JSON.parse(readFileSync("package.json", "utf8")).scripts ?? {},
) {
  return texts.flatMap(({ file, text }) => {
    // The proofs are full of made-up files, and the change log tells what once was
    if (RECORD.test(text) || file === "eslint-rules/history.test.mjs" || file.startsWith("tests/logic/")) return [];
    const now = text.replace(/^## Change log[\s\S]*?(?=^## )/m, (log) => log.replace(/[^\n]/g, " "));
    return [
      ...[...now.matchAll(FILE)]
        .filter(([name]) => !existsSync(name))
        .map((m) => ({ file, line: lineOf(now, m.index), name: m[0], what: "no such file" })),
      ...[...now.matchAll(COMMAND)]
        .filter(([, name]) => !(name in scripts))
        .map((m) => ({ file, line: lineOf(now, m.index), name: m[0], what: "no such command in package.json" })),
    ];
  });
}
