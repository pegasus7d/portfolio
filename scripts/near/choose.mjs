import path from "node:path";

const NO_PAGE = /^(docs|eslint-rules|scripts|tests\/logic|tests\/dev)\/|\.md$|\.githooks/;

/**
 * Which browser tests can these files reach? `reached` is the list of the last full run: file to tests.
 * `unknown` are files that list does not know, so any test may be the one.
 */
export function choose(changed, reached, exists) {
  const tests = new Set(),
    unknown = [];
  for (const file of changed) {
    if (NO_PAGE.test(file) && !file.startsWith("content/")) continue;
    if (/^tests\/e2e\/.*\.e2e\.ts$/.test(file)) {
      if (exists(file)) tests.add(path.basename(file, ".ts"));
      continue;
    }
    // A style belongs to the parts in the same folder. The ones in app/ belong to every page
    const near = !file.endsWith(".css")
      ? [file].filter((f) => f in reached)
      : path.dirname(file) === "app"
        ? []
        : Object.keys(reached).filter((f) => path.dirname(f) === path.dirname(file));
    if (!near.length) unknown.push(file);
    for (const one of near) for (const test of reached[one]) tests.add(test);
  }
  return { tests: [...tests].sort(), unknown };
}
