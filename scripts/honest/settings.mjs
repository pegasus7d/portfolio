/** Reads how strict every check is at this moment: what each tool leaves out, which rules are on, and how far a number may go. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { ESLint } from "eslint";
import ts from "typescript";
import { EXCEPTIONS } from "../dead/exceptions.mjs";
import { LEFT_OUT } from "../health/ours.mjs";
import { MISTAKES } from "../mutants/mistakes.mjs";
import { LEAST, LEAST_SHARED } from "../twice/find.mjs";
import { KNOWN } from "../twice/known.mjs";

const read = (file) => readFileSync(file, "utf8");
const json = (file) => JSON.parse(read(file));

/** Which rules a file has to follow. The first line that fits counts. */
const SORTS = [
  ["the kit", /^components\/stageshow\/kit\/.*\.tsx?$/],
  ["styles", /\.css$/],
  ["texts", /^content\/.*\.md$/],
  ["tests", /^tests\/.*\.ts$/],
  ["code of the site", /\.tsx?$/],
  ["scripts", /\.mjs$/],
];
/** Made by Next.js, or a style file of the kit, which has its own way of writing */
const sortOf = (file) => SORTS.find(([, fits]) => fits.test(file))?.[0];

/** The settings of TypeScript that find mistakes. true is strict, except for the last ones, where false is. */
const STRICT = [
  "strict",
  "noImplicitAny",
  "strictNullChecks",
  "strictFunctionTypes",
  "strictBindCallApply",
  "strictPropertyInitialization",
  "noImplicitThis",
  "useUnknownInCatchVariables",
  "alwaysStrict",
  "noUncheckedIndexedAccess",
  "exactOptionalPropertyTypes",
  "noFallthroughCasesInSwitch",
  "noImplicitOverride",
  "noUnusedParameters",
];

/** What every rule is set to, for each sort of file. A file with fewer or weaker rules than its sort is found here too. */
async function rulesOf(files) {
  const eslint = new ESLint(),
    sorts = {},
    unread = [];
  for (const file of files) {
    const sort = sortOf(file);
    if (!sort) continue;
    if (await eslint.isPathIgnored(file)) {
      unread.push(`ESLint does not read ${file}`);
      continue;
    }
    const { rules = {} } = (await eslint.calculateConfigForFile(file)) ?? {};
    const on = Object.fromEntries(
      Object.entries(rules)
        .filter(([, [level]]) => level === 2)
        .map(([name, [, ...how]]) => [name, how.length ? JSON.stringify(how) : ""]),
    );
    (sorts[sort] ??= []).push({ file, on });
  }
  return { sorts, unread };
}

/** What `bun run check`, `bun run ci` and the two git hooks start. Comments do not count. */
function gates() {
  const { scripts } = json("package.json"),
    plain = (text) => text.replace(/\/\*[\s\S]*?\*\/|^\s*(#|\/\/).*$/gm, "");
  return {
    ...Object.fromEntries(Object.entries(scripts).map(([name, line]) => [`package.json, ${name}`, line])),
    ...Object.fromEntries(
      ["scripts/ci.mjs", ".githooks/pre-commit", ".githooks/pre-push", "scripts/dead.mjs"].map((f) => [
        f,
        plain(read(f)),
      ]),
    ),
  };
}

/** `files`: every file of the project. `cheats`: what stands in the code and needs a yes, from cheats.mjs. */
export async function settings(files, cheats) {
  const { options, fileNames } = ts.parseJsonConfigFileContent(
    ts.readConfigFile("tsconfig.json", ts.sys.readFile).config,
    ts.sys,
    process.cwd(),
  );
  const checked = new Set(fileNames.map((f) => path.relative(process.cwd(), f))),
    { sorts, unread } = await rulesOf(files),
    times = new Map();
  const numbered = (name) => {
    times.set(name, (times.get(name) ?? 0) + 1);
    return times.get(name) > 1 ? `${name}, number ${times.get(name)}` : name;
  };
  const limits = json("scripts/health/limits.json");
  return {
    exceptions: [
      ...EXCEPTIONS.map((e) => `bun run dead leaves out ${e.where}${e.name ? `, ${e.name}` : ""}`),
      ...KNOWN.map((k) => `bun run twice leaves out ${k.places.join(" and ")}`),
      ...LEFT_OUT.map(([where]) => `coverage does not count ${where}`),
      ...unread,
      ...files.filter((f) => /\.(ts|tsx|mts)$/.test(f) && !checked.has(f)).map((f) => `TypeScript does not read ${f}`),
      ...cheats.map((c) => numbered(`${c.file}: ${c.name}`)),
    ],
    sorts,
    strict: Object.fromEntries(
      STRICT.map((name) => [
        name,
        options[name] ?? (options.strict && ts.getStrictOptionValue?.(options, name)) ?? false,
      ]),
    ),
    gates: gates(),
    // Named by what may not happen to them
    mayNotFall: { "coverage, in percent": limits.coverage, "mistakes on purpose": MISTAKES.length },
    mayNotRise: {
      "home page, in KB": limits.homeKB,
      "lines in .prettierignore": read(".prettierignore")
        .split("\n")
        .filter((line) => /^[^#\s]/.test(line)).length,
      "all checks before a push, in seconds": limits.gateSeconds,
      // Two of these are for every file. A file that may be longer than that is one more line here
      "files that may be longer than others": Object.keys(limits.lines).length - 2,
      ...Object.fromEntries(Object.entries(limits.lines).map(([name, n]) => [`lines in ${name}`, n])),
      ...Object.fromEntries(
        Object.entries({ LEAST, LEAST_SHARED }).flatMap(([name, sizes]) =>
          Object.entries(sizes).map(([k, n]) => [`bun run twice, ${name}.${k}`, n]),
        ),
      ),
    },
  };
}
