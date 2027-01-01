/** One home for each value that is used more than once. The rules read the values from that home, so they never go out of date. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./imports.mjs";
import { rule, say } from "./tree.mjs";

const read = (file) => readFileSync(path.join(ROOT, file), "utf8");
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
/** Every piece of text in the code, also between two tags */
const texts = (look) => ({
  JSXText: (n) => look(n, n.value),
  Literal: (n) => typeof n.value === "string" && look(n, n.value),
  TemplateElement: (n) => look(n, n.value.raw),
});

/** EMAIL, LINKEDIN and GITHUB, each with what finds it. A project on GitHub has its own address, which goes on after mine. */
const ADDRESSES = [...read("lib/address.ts").matchAll(/\b([A-Z]+) = "([^"]+)"/g)].map(([, name, url]) => [
  name,
  new RegExp(`${escaped(url.replace(/^https:\/\/(www\.)?/, ""))}(?![\\w-]|/\\w)`, "i"),
]);

/** Every fact in lib/facts.ts, and the words in which it is told. Each ( ) is a number, and the names say which fact it is. */
const FACTS = Object.fromEntries(
  [...read("lib/facts.ts").matchAll(/^ {2}(\w+): "?([\d,]+)"?,/gm)].map(([, name, value]) => [name, value]),
);
const twice = (...names) => [...names, ...names];
const TOLD = [
  [/\b(\d[\d,]*) (?:built-in )?integrations\b/gi, "integrations"],
  [/\b(\d[\d,]*) (?:business )?apps\b/gi, "integrations"],
  [/\b(\d[\d,]*) commits\b/gi, "commits"],
  [/\b(\d[\d,]*) (?:enterprise )?customers\b/gi, "customers"],
  [/\b(\d[\d,]*) applications\b/gi, "applications"],
  [/\b(\d[\d,]*)\+? (?:production )?videos\b/gi, "videos"],
  // Only beside their own words: another project may also go from 100% to 65%, or from 9 to 5 ms
  [/lookup latency from (\d+) to (\d+) ms/gi, "lookupBefore", "lookupAfter"],
  [
    /"Finding a user.*?before: (\d+), after: (\d+), from: "(\d+) ms", to: "(\d+) ms"/g,
    ...twice("lookupBefore", "lookupAfter"),
  ],
  [/\bbuilds (?:down from )?(\d+) to (\d+) min/gi, "buildBefore", "buildAfter"],
  [/\bbuilds take (\d+) minutes instead of (\d+)/gi, "buildAfter", "buildBefore"],
  [/build", before: (\d+), after: (\d+), from: "(\d+) min", to: "(\d+) min"/g, ...twice("buildBefore", "buildAfter")],
  [/\bcoverage from (\d+)% to (\d+)%/gi, "coverageBefore", "coverageAfter"],
  [
    /covered by tests", before: (\d+), after: (\d+), from: "(\d+)%", to: "(\d+)%"/g,
    ...twice("coverageBefore", "coverageAfter"),
  ],
  [/\b(\d+) (?:regression )?(?:tests|cases)\b/gi, "tests"],
  [/\b(\d+) (?:AI )?providers\b/gi, "providers"],
  [/\bworkers from 1 to (\d+)\b/gi, "workers"],
  [/\b1 to (\d+) workers\b/gi, "workers"],
  [/\bidle(?: worker)? time (?:fell )?by (\d+)%/gi, "idleLess"],
  [/\bidle (\d+)% less\b/gi, "idleLess"],
  [/\b(\d+)% less(?: idle\b| time wasted|")/gi, "idleLess"],
];
/**
 * Reads the facts out of a text: which one, the number that is written, and the number in lib/facts.ts
 * @param {string} text
 * @returns {{ name: string, said: string, real: string, all: string }[]}
 */
export const factsIn = (text) =>
  TOLD.flatMap(([words, ...names]) =>
    [...text.matchAll(words)].flatMap(([all, ...numbers]) =>
      numbers.map((said, i) => ({ name: names[i], said, real: FACTS[names[i]], all })),
    ),
  );

export const oneHomeRules = {
  "one-address": rule(
    {
      typed: say(
        "My address ({{name}}) is typed by hand here.",
        "Email, LinkedIn and GitHub stood in four files until 1 Jan 2027. After a change, one forgotten place sends people to the old address.",
        "Use {{name}} from @/lib/address, and plainAddress({{name}}) for the words people read.",
      ),
    },
    (context) =>
      context.filename.endsWith("/lib/address.ts")
        ? {}
        : texts((node, text) => {
            for (const [name, found] of ADDRESSES)
              if (found.test(text)) context.report({ node, messageId: "typed", data: { name } });
          }),
  ),

  "one-fact": rule(
    {
      other: say(
        '"{{all}}" says {{said}}, but {{name}} in lib/facts.ts is {{real}}.',
        "The same fact stands on several pages. A recruiter who reads two numbers believes neither.",
        "Find out which one is true and correct the other: here, or in lib/facts.ts. Is it about something else? Use other words.",
      ),
    },
    // The texts in content/, where nothing can be read from a variable
    (context) =>
      context.filename.endsWith(".md")
        ? texts((node, text) => {
            for (const { said, real, ...fact } of factsIn(text))
              if (said !== real) context.report({ node, messageId: "other", data: { said, real, ...fact } });
          })
        : {},
  ),
};
