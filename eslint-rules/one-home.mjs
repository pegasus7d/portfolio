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

/** Every screen in lib/screens.ts, as condition and name */
const SCREENS = new Map(
  [...read("lib/screens.ts").matchAll(/^ {2}(\w+): "(.+)",$/gm)].map(([, name, condition]) => [condition, name]),
);
const SCREEN_SAYS = {
  code: say(
    "This screen size is typed by hand: {{got}}.",
    "The code and the styles must change at the same width, or a phone gets the drawing of a desktop.",
    "Write matchMedia(SCREENS.phone) with SCREENS from @/lib/screens. Is the case missing there? Add it with a name.",
  ),
  style: say(
    "{{got}} is not one of the screens in lib/screens.ts.",
    "There were more than twenty combinations, and a low window was written with 499, 500, 699 and 799. Parts of one page then change at different moments.",
    "Use one of these: {{all}}. Is it really another case, needed only here? Say which one above it: /* by hand: an upright tablet */. Needed twice? Give it a name in lib/screens.ts.",
  ),
};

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

  "named-screen": rule(SCREEN_SAYS, (context) =>
    context.filename.endsWith("/lib/screens.ts")
      ? {}
      : texts((node, text) => {
          const got = text.match(/\((?:min|max)-(?:width|height):[^)]*\)/)?.[0];
          // The widths in sizes="" tell the browser which picture to load. They are no screen of ours.
          if (got && node.parent.name?.name !== "sizes") context.report({ node, messageId: "code", data: { got } });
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

/** A scene is everything whose class begins alike: .vy-mark and .vy-port are both "vy" */
const sceneOf = (selector) => selector.match(/\.([a-z][a-z0-9]*)/i)?.[1];
/** A time typed by hand. As good as nothing, as for less motion, is none. */
const timesIn = (text) =>
  [...text.matchAll(/(?<![\w.#-])(\d*\.?\d+)(m?s)\b/g)]
    .map(([got, n, unit]) => [got, Number(n) * (unit === "s" ? 1000 : 1)])
    .filter(([, ms]) => ms > 1);

/** Is there a comment "by hand: <why>" that ends right above this? */
const reasonAbove = ({ sourceCode }, node) =>
  sourceCode.comments.some(
    ({ value, loc }) => loc.end.line === node.loc.start.line - 1 && /by hand:\s*\S+\s+\S+/.test(value),
  );

export const oneHomeCss = {
  "named-screen": rule(SCREEN_SAYS, (context) => ({
    "Atrule[name='media']"(node) {
      const got = context.sourceCode.getText(node.prelude).replace(/\s+/g, " ").trim();
      if (!/width|height/.test(got)) return;
      // A screen may be asked for together with something else, such as (hover: hover)
      const size = got
        .split(" and ")
        .filter((part) => /width|height|orientation/.test(part))
        .join(" and ");
      if (!SCREENS.has(size) && !reasonAbove(context, node))
        context.report({
          node: node.prelude,
          messageId: "style",
          data: { got, all: [...SCREENS].map(([condition, name]) => `${condition} ${name}`).join("; ") },
        });
    },
  })),

  "one-rhythm": rule(
    {
      again: say(
        "{{got}} is typed a second time in this scene (first in line {{line}}).",
        "Movements that belong together drift apart when someone changes only one of them. The system drawing had the same step in three places until 1 Jan 2027.",
        "Give it a name at the top of the scene, such as --step: {{got}}, with a comment that says what it is, and write var(--step) or calc(var(--step) / 2) in each place.",
      ),
      counted: say(
        "{{got}} is counted out by hand for one item of a row.",
        "Each item waits one step longer than the one before. Typed one by one, a new speed has to be worked out for every line.",
        "Name the step on the row, such as --step: 90ms, and write calc(var(--step) * 2).",
      ),
    },
    (context) => {
      const first = new Map(),
        { sourceCode } = context;
      return {
        Declaration(node) {
          if (!/^(transition|animation)/.test(node.property)) return;
          const selectors = [];
          for (let n = sourceCode.getParent(node); n; n = sourceCode.getParent(n))
            if (n.type === "Rule") selectors.unshift(sourceCode.getText(n.prelude));
          const selector = selectors.join(" "),
            scene = sceneOf(selector);
          // The same time twice in one declaration counts once: the list is read as a whole
          for (const [got, ms] of new Map(timesIn(sourceCode.getText(node.value)).map((t) => [t[1], t])).values()) {
            const at = `${scene} ${ms}`,
              line = first.get(at);
            if (/-delay$/.test(node.property) && /:nth-child\(\d/.test(selector))
              context.report({ node, messageId: "counted", data: { got } });
            else if (scene && line) context.report({ node, messageId: "again", data: { got, line: String(line) } });
            else first.set(at, node.loc.start.line);
          }
        },
      };
    },
  ),
};
