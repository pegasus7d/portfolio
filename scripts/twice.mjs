/**
 * Finds what is written twice and should be shared: bun run twice
 * It compares functions with all names taken out, so a copy with other names is found too, and it looks for the same
 * steps in a row in .ts, .tsx, .mjs and .css files. Two alike on purpose? Add them to scripts/twice/known.mjs, with the reason.
 *
 * bun run twice --write     also writes docs/SHARED.md again, the list of what is already shared
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { everythingTwice, sharedIn } from "./twice/find.mjs";
import { KNOWN } from "./twice/known.mjs";
import { forSite, forTests } from "./twice/read.mjs";

const LIST = "docs/SHARED.md";
const table = (offered) => `| Name | What it does | File |
| --- | --- | --- |
${offered.map(({ name, says, file }) => `| \`${name}\` | ${says.replaceAll("|", "\\|")} | \`${file}\` |`).join("\n")}
`;
const list = `# What is already shared

Look here before you write something new. Made from the code by \`bun run twice --write\`, so do not edit it by hand: the
words are the comment above each function. Something shared that is missing here belongs in \`lib/\`, \`hooks/\` or \`components/ui/\`.

## For the site

${table(forSite)}
## For tests

The steps and the data that tests share. What a test expects stays in the test itself.

${table(forTests)}`;
if (process.argv.includes("--write")) {
  mkdirSync("docs", { recursive: true });
  writeFileSync(LIST, list);
  console.log(`Written: ${LIST}, ${forSite.length} for the site and ${forTests.length} for tests.\n`);
}

const idOf = (p) => `${p.file}#${p.top}`,
  covers = (k, g) => g.places.every((p) => k.places.includes(idOf(p)));
const all = everythingTwice(),
  found = all.filter((g) => !KNOWN.some((k) => covers(k, g))),
  old = KNOWN.filter((k) => !all.some((g) => covers(k, g)));
const stale = !existsSync(LIST) || readFileSync(LIST, "utf8") !== list,
  count = found.length + old.length + (stale ? 1 : 0);

const left = all.length - found.length;
console.log(
  count
    ? `Twice: ${count} ${count === 1 ? "thing" : "things"} to repair.`
    : `Clean: nothing is written twice. (${left} known, each with its reason in scripts/twice/known.mjs)`,
);
for (const { places } of found) {
  const shared = sharedIn(places),
    style = places[0].file.endsWith(".css");
  console.log(`\nWritten twice\n${places.map((p) => `  ${p.file}:${p.line}  ${p.top}`).join("\n")}`);
  if (shared)
    console.log(
      `  What to do: use ${shared.top} from ${shared.file}. It already does this. If a small thing is missing there, add it there.`,
    );
  else if (style)
    console.log("  What to do: write the settings once, with both selectors in front, or as one shared class.");
  else if (places.every((p) => p.file.startsWith("tests/")))
    console.log(
      "  What to do: move the step to tests/e2e/site.ts, or write one test over a list. Only if each test can still be read alone.",
    );
  else if (places.every((p) => /^(tests|scripts|eslint-rules)\//.test(p.file)))
    console.log("  What to do: move it to a small file beside them, and import it in both places.");
  else
    console.log(
      "  What to do: move it to lib/ (logic), hooks/ (uses React) or a shared part in components/ui/, and use it in both places.",
    );
}
if (found.length)
  console.log(
    "\nWhy it matters: a repair is made in one of the two and forgotten in the other. Then the same thing behaves in two ways.\nAlike by chance, or on purpose? Add both places to scripts/twice/known.mjs, with the reason.",
  );
for (const k of old)
  console.log(
    `\nAn exception that is no longer needed\n  ${k.places.join("  and  ")}\n  What to do: delete that line in scripts/twice/known.mjs.`,
  );
if (stale)
  console.log(
    `\nThe list of what is already shared is old\n  ${LIST}\n  Why it matters: people and agents look there first, and write a second one of what they do not find.\n  What to do: run \`bun run twice --write\` and commit the file.`,
  );
console.log(
  "\nWhat this cannot see: two functions that do the same thing in a different way, the same steps in another order, a copy\nwith a line added in the middle of a short function, and pairs too small to count. Read docs/SHARED.md before you write.",
);
process.exit(count ? 1 : 0);
