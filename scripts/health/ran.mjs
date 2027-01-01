/**
 * Chromium and Node.js both write down which parts of the built code ran. This finds the place in our own .ts and
 * .tsx files for each part, with the source maps that a build with COVERAGE=1 makes.
 */
import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/** The numbers in a source map are packed: five bits in each letter, the lowest bit of all is the sign */
function unpack(text) {
  const out = [];
  let value = 0,
    shift = 0;
  for (const letter of text) {
    const bits = LETTERS.indexOf(letter);
    value += (bits & 31) << shift;
    if (bits & 32) shift += 5;
    else {
      out.push(value & 1 ? -(value >> 1) : value >> 1);
      value = 0;
      shift = 0;
    }
  }
  return out;
}

/** Every known place of one built file: where it is there, and which file, line and column of ours it came from */
function placesOf(file, ours) {
  const text = readFileSync(file, "utf8"),
    starts = [0];
  // The last line says where the map is. Its name is not the name of the file.
  const pointer = text.match(/\/\/# sourceMappingURL=(\S+\.map)\s*$/)?.[1],
    mapFile = pointer && path.join(path.dirname(file), decodeURIComponent(pointer));
  if (!mapFile || !existsSync(mapFile)) return { places: [], size: 0 };
  for (let i = text.indexOf("\n"); i >= 0; i = text.indexOf("\n", i + 1)) starts.push(i + 1);
  const map = JSON.parse(readFileSync(mapFile, "utf8")),
    places = [];
  // The browser's maps count from the project, the server's from the built file
  const nameOf = (s) =>
    s.startsWith(".")
      ? path.relative(".", path.join(path.dirname(file), decodeURIComponent(s)))
      : s.replace("turbopack:///[project]/", "");
  for (const { offset, map: part } of map.sections ?? [{ offset: { line: 0, column: 0 }, map }]) {
    const names = part.sources.map(nameOf);
    if (!names.some((n) => ours.has(n))) continue;
    let source = 0,
      line = 0,
      column = 0;
    part.mappings.split(";").forEach((row, i) => {
      let at = i === 0 ? offset.column : 0;
      for (const one of row ? row.split(",") : []) {
        const [move, ...from] = unpack(one);
        at += move;
        if (from.length) {
          source += from[0];
          line += from[1];
          column += from[2];
        }
        places.push({
          at: starts[offset.line + i] + at,
          file: from.length && ours.has(names[source]) ? names[source] : "",
          line,
          column,
          ran: false,
        });
      }
    });
  }
  return { places: places.filter((p) => p.file), size: text.length };
}

/** Marks the places that ran. The engine gives ranges inside ranges, and the smallest one around a place counts. */
function mark({ places, size }, functions, inFunction) {
  const ran = new Uint8Array(size + 1);
  const ranges = functions
    .flatMap((f) => f.ranges)
    .sort((a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset);
  for (const r of ranges) ran.fill(r.count ? 1 : 0, r.startOffset, r.endOffset);
  const files = new Set();
  for (const p of places)
    if (ran[p.at]) {
      p.ran = true;
      if (inFunction(p)) files.add(p.file);
    }
  return files;
}

/**
 * `raw` is a folder with what Chromium and Node.js wrote. Gives back the places for each of our files, and which of our
 * files each test file reaches. Code outside of functions runs as soon as a file is loaded, so that alone is not reaching it.
 */
export function readRan(raw, files, inFunction) {
  const ours = new Set(files),
    built = new Map(),
    reached = {};
  // Also files that no test loaded, so they count as not run
  for (const file of globSync(".next/{static,server}/**/*.js")) {
    const found = placesOf(file, ours);
    if (found.places.length) built.set(path.resolve(file), found);
  }
  for (const file of globSync(`${raw}/*.json`)) {
    const test = path.basename(file).match(/^(.+\.e2e)\./)?.[1];
    for (const { url, functions } of JSON.parse(readFileSync(file, "utf8")).result) {
      // The browser knows the address, Node.js the file
      const [, chunk] = url.split("/_next/static/"),
        at = chunk
          ? path.resolve(".next/static", decodeURIComponent(chunk.split("?")[0]))
          : url.startsWith("file:")
            ? new URL(url).pathname
            : "";
      const one = built.get(decodeURIComponent(at));
      if (!one) continue;
      for (const ours of mark(one, functions, inFunction))
        if (test && !(reached[ours] ??= []).includes(test)) reached[ours].push(test);
    }
  }
  const byFile = new Map();
  for (const { places } of built.values())
    for (const p of places) {
      if (!byFile.has(p.file)) byFile.set(p.file, []);
      byFile.get(p.file).push(p);
    }
  return { places: byFile, reached };
}
