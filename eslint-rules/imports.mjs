import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Follows imports from file to file, so a rule can see what a part really brings with it. It reads
 * the text of the files, and every file only once per run, so it costs a few milliseconds.
 */
export const ROOT = path.resolve(import.meta.dirname, "..");
const files = new Map();
const text = (file) => {
  if (!files.has(file)) files.set(file, readFileSync(file, "utf8"));
  return files.get(file);
};

/** The real file behind an import, or the name of the package */
export function resolve(from, name) {
  const base = name.startsWith("@/")
    ? path.join(ROOT, name.slice(2))
    : name.startsWith(".")
      ? path.resolve(path.dirname(from), name)
      : null;
  if (!base) return name;
  return (
    [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find(
      (f) => /\.\w+$/.test(f) && existsSync(f),
    ) ?? name
  );
}

const onlyTypes = (words) =>
  /^\s*type\b/.test(words) ||
  (/^\s*\{[^}]*\}\s*$/.test(words) &&
    words
      .replace(/[{}]/g, "")
      .split(",")
      .every((w) => !w.trim() || /^\s*type\s/.test(w)));
/** What a file imports when it loads. Types are gone by then, and import() waits until it is asked for. */
export function importsOf(file, code = text(file)) {
  const found = [];
  for (const [, words, name] of code.matchAll(
    /^[ \t]*(?:import|export)\s+(?:([\w*{][^;"'`]*?)\s*from\s*)?["']([^"']+)["']/gm,
  ))
    if (!words || !onlyTypes(words)) found.push(name);
  return found.map((name) => resolve(file, name));
}
const known = new Map();
const cached = (file) => {
  if (!known.has(file)) known.set(file, /\.tsx?$/.test(file) && existsSync(file) ? importsOf(file) : []);
  return known.get(file);
};

/** Every file and package that comes along with these ones, each with the file that asked for it */
export function reach(start, from) {
  const seen = new Map(start.map((f) => [f, from]));
  for (const file of seen.keys())
    if (path.isAbsolute(file)) for (const next of cached(file)) if (!seen.has(next)) seen.set(next, file);
  return seen;
}
export const short = (file) => (path.isAbsolute(file) ? path.relative(ROOT, file) : file);

/** The style files that app/layout.tsx brings to every page */
const ALWAYS = ["app/globals.css", "app/page.css", "app/calm.css"];
const styleFiles = () =>
  ["app", "components"].flatMap((dir) =>
    readdirSync(path.join(ROOT, dir), { recursive: true })
      .filter((f) => f.endsWith(".css"))
      .map((f) => path.join(ROOT, dir, f)),
  );
/** Does any style file speak of this class, alone or together with others? */
let spoken;
export function isStyled(name) {
  spoken ??= new Set(
    styleFiles().flatMap((f) =>
      [...selectorsIn(f)].flatMap((one) => [...one.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1])),
    ),
  );
  return spoken.has(name);
}
/** Which style files dress a class. Styles that are on every page do not count. */
let classes;
export function homesOf(name) {
  if (!classes) {
    classes = new Map();
    const always = new Set(ALWAYS.flatMap((f) => [...dressed(path.join(ROOT, f))]));
    for (const file of styleFiles()) {
      for (const c of dressed(file)) if (!always.has(c)) classes.set(c, (classes.get(c) ?? new Set()).add(file));
    }
  }
  return classes.get(name);
}
/** What stands before each block of a style file */
const selectorsIn = (file) =>
  [
    ...text(file)
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .matchAll(/([^{};]*)\{/g),
  ].map(([, selectors]) => selectors);
/** In ".stage .phone" only the phone gets the style: naming the stage does not dress it */
const dressed = (file) =>
  new Set(
    selectorsIn(file).flatMap((selectors) =>
      selectors
        .replace(/\([^()]*(\([^()]*\)[^()]*)*\)|\[[^\]]*\]/g, "")
        .split(",")
        .flatMap((one) =>
          [
            ...(
              one
                .trim()
                .split(/[\s>+~]+/)
                .at(-1) ?? ""
            ).matchAll(/\.([a-zA-Z][\w-]*)/g),
          ].map((m) => m[1]),
        ),
    ),
  );
