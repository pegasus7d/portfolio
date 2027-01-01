/** Puts the tables into docs/SPEED.md, between the two marks. The sentences around them are written by hand. */
import { readFileSync, writeFileSync } from "node:fs";
import { counts, runs } from "./plan.mjs";
import { byChapter, byPage, forVisitors } from "./sum.mjs";

const FILE = "docs/SPEED.md",
  BEGIN = "<!-- numbers: written by bun run bench -->",
  END = "<!-- end of the numbers -->";

/** `old` and `now` are commits. Only their runs are used, and only the ones that were not disturbed. */
export function write(old, now) {
  const all = runs().filter((r) => r.commit === now || (old && r.commit === old)),
    good = all.filter(counts).map((r) => ({ ...r, side: r.commit === now ? "new" : "old" }));
  const thrown = all.filter((r) => r.result && !counts(r)).length,
    failed = all.filter((r) => r.failed).length,
    wrong = good.filter((r) => r.result.wrong.length);
  const date = new Date(Math.max(...good.map((r) => r.at))).toLocaleDateString("en-CA");
  const text = readFileSync(FILE, "utf8"),
    [before, rest] = text.split(BEGIN),
    after = rest?.split(END)[1];
  if (after === undefined)
    throw new Error(`${FILE} has lost its marks "${BEGIN}" and "${END}". Put them back around the tables.`);
  const numbers = [
    `Measured on ${date} at commit ${now}${old ? `, against ${old}` : ""}. ${good.length} runs count, ${thrown} were disturbed and thrown away, ${failed} did not finish, ${wrong.length} saw an error on the page.`,
    "Each cell is the middle, then the lowest and the highest, then the number of runs.",
    `### What a visitor notices\n\n${forVisitors(good)}`,
    `### Chapter by chapter, new\n\nThe last number in the brackets is the number of runs. At rest is 25 seconds after arriving; 0 means nothing is drawn.\n\n${byChapter(good, "new")}`,
    ...(old ? [`### Chapter by chapter, old\n\n${byChapter(good, "old")}`] : []),
    `### What each page sends\n\nBefore anybody scrolls, on a computer: the middle of ${good.filter((r) => r.key === "bytes" && r.side === "new").length} runs${old ? " for each side" : ""}.\n\n${byPage(good)}`,
  ].join("\n\n");
  writeFileSync(FILE, `${before}${BEGIN}\n\n${numbers}\n\n${END}${after}`);
  console.log(`${FILE} has the new numbers. Read the sentences above them again: they are written by hand.`);
}
