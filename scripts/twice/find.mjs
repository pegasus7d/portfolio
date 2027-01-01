/** Finds what is there twice: functions with the same shape, and the same steps in a row. */
import { codeRows, functions, isTestHelper, styleRows } from "./read.mjs";

/**
 * The smallest size that counts, chosen by looking at what is in this project (1 Jan 2027). Everything from here up was
 * a real copy. Below it, most pairs are alike by chance: a button in a list, a table of numbers, "display: flex" with a gap.
 */
export const LEAST = { shape: 28, code: 60, style: 7 };
/** What lib/, hooks/ and the helpers for tests already offer is there to be used, so a smaller copy of that counts too */
export const LEAST_SHARED = { shape: 7, inside: 20, code: 40 };

/** A helper for tests is there for other tests only */
const isShared = (p, places) =>
  p.open &&
  (/^(lib|hooks)\//.test(p.file) || (isTestHelper(p.file) && places.every((o) => o.file.startsWith("tests/"))));
/** The shared part that one of these places is, or lies in */
export const sharedIn = (places) => places.find((p) => isShared(p, places));

/** Small functions are often alike by chance. One that asks for the same two things, like .matchMedia().matches, is not. */
const small = (f) => f.size >= LEAST_SHARED.shape && (f.shape.match(/ ?\.\w+/g) ?? []).length >= 2;
const copiesShared = (group) =>
  group.some(
    (s) => isShared(s, group) && (s.whole || s.size >= LEAST_SHARED.inside) && group.some((f) => f.file !== s.file),
  );

function sameShape() {
  const byShape = Map.groupBy(
    functions.filter((f) => f.size >= LEAST.shape || small(f)),
    (f) => f.shape,
  );
  const groups = [...byShape.values()]
      .filter((g) => g.length > 1 && (g[0].size >= LEAST.shape || copiesShared(g)))
      .sort((x, y) => y[0].size - x[0].size),
    kept = [];
  // A pair inside a bigger pair is the same news again
  const inside = (f, g) => g.some((o) => o.file === f.file && o.from <= f.from && f.to <= o.to);
  for (const g of groups) if (!kept.some((k) => g.every((f) => inside(f, k)))) kept.push(g);
  return kept.map((places) => ({ size: places[0].size, places }));
}

/** The longest equal rows in two places. A row is found by its first `least` steps and then followed to its end. */
function sameRow(rows, least) {
  const starts = new Map(),
    found = [],
    done = new Set();
  rows.forEach(({ row }, f) => {
    for (let i = 0; i + least <= row.length; i++) {
      const key = row
        .slice(i, i + least)
        .map((s) => s.is)
        .join("\u0001");
      if (!starts.has(key)) starts.set(key, []);
      starts.get(key).push([f, i]);
    }
  });
  for (const all of starts.values())
    for (let x = 0; x < all.length; x++)
      for (let y = x + 1; y < all.length; y++) {
        const [f, i] = all[x],
          [g, j] = all[y],
          a = rows[f].row,
          b = rows[g].row;
        // Told already, as part of a longer row
        if (done.has(`${f} ${g} ${i} ${j}`) || (f === g && j - i < least)) continue;
        let long = 0;
        while (
          i + long < a.length &&
          j + long < b.length &&
          a[i + long].is === b[j + long].is &&
          !(f === g && i + long >= j)
        ) {
          done.add(`${f} ${g} ${i + long} ${j + long}`);
          long++;
        }
        const place = (file, row, at) => ({
          file,
          line: row[at].line,
          last: row[at + long - 1].line,
          top: row[at].top,
          open: row[at].open,
        });
        found.push({ size: long, places: [place(rows[f].file, a, i), place(rows[g].file, b, j)] });
      }
  return found.sort((a, b) => b.size - a.size);
}

/** Each pair or group once, the biggest first */
export function everythingTwice() {
  const kept = sameShape(),
    covers = (g, p) => g.places.some((o) => o.file === p.file && o.line <= p.line && p.last <= o.last);
  const rows = [
    ...sameRow(codeRows, LEAST_SHARED.code).filter((r) => r.size >= LEAST.code || sharedIn(r.places)),
    ...sameRow(styleRows, LEAST.style),
  ];
  for (const r of rows) if (!kept.some((g) => r.places.every((p) => covers(g, p)))) kept.push(r);
  return kept;
}
