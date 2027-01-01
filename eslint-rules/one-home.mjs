/** One home for each value that is used more than once. The rules read the values from that home, so they never go out of date. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./imports.mjs";
import { shared } from "./names.mjs";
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
const ADDRESSES = [...read("lib/address.ts").matchAll(/\b(NAME|EMAIL|LINKEDIN|GITHUB) = "([^"]+)"/g)].map(
  ([, name, url]) => [name, new RegExp(`${escaped(url.replace(/^https:\/\/(www\.)?/, ""))}(?![\\w-]|/\\w)`, "i")],
);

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

/** Every whole colour of the page, as 0xffd79a, with its name. Black and white belong to nobody. */
const numberOf = (hex) => Number(`0x${hex.length === 4 ? hex.replace(/[^#]/g, "$&$&").slice(1) : hex.slice(1)}`);
let pageColours;
const ofPage = () =>
  (pageColours ??= new Map(
    [...shared()]
      .filter(([, value]) => /^#([\da-f]{3}|[\da-f]{6})$/i.test(value))
      .map(([name, value]) => [numberOf(value), name]),
  ));
const COATS = new Map(
  [...read("components/lighthouse/world/paints.ts").matchAll(/^ {2}(\w+): (0x[\da-f]{6}),$/gm)].map(([, name, hex]) => [
    Number(hex),
    name,
  ]),
);

export const oneHomeRules = {
  "one-address": rule(
    {
      typed: say(
        "My {{name}} is typed by hand here.",
        "My email stood in four files until 1 Jan 2027, and my name in six. After a change, one forgotten place sends people to the old address.",
        "Use {{name}} from @/lib/address, and plainAddress({{name}}) for the words people read.",
      ),
    },
    (context) =>
      context.filename.endsWith("/lib/address.ts")
        ? {}
        : texts((node, text) => {
            for (const [name, found] of ADDRESSES)
              // A test says by itself which name it expects on the page
              if (found.test(text) && !(name === "NAME" && context.filename.includes("/tests/")))
                context.report({ node, messageId: "typed", data: { name } });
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

  "one-paint": rule(
    {
      page: say(
        "{{got}} is {{name}} of the page, typed by hand.",
        "When the page gets another colour, this place keeps the old one, and nobody notices.",
        "In a style write var({{name}}). Where no style can be read, take it from @/lib/site, where a test compares it with the page.",
      ),
      coat: say(
        "{{got}} is COAT.{{name}}, typed by hand.",
        "The tower and the boats are painted alike. The same paint stood in three files until 1 Jan 2027.",
        "Write COAT.{{name}} with COAT from @/components/lighthouse/world/paints.",
      ),
      twice: say(
        "{{got}} is typed a second time in this file (first in line {{line}}).",
        "Nobody can tell whether the two are one paint or alike by chance, and a change reaches only one.",
        "Give it a name that says what it is the paint of, such as const MAST = {{got}}.",
      ),
    },
    (context) => {
      if (/\/(lib\/site|paints)\.ts$|\/tests\//.test(context.filename)) return {};
      const first = new Map();
      return {
        Literal(node) {
          const got = node.raw;
          const isPaint = /^0x[\da-f]{6}$/i.test(got),
            isColour = /^["'`]#([\da-f]{3}|[\da-f]{6})["'`]$/i.test(got);
          if (!isPaint && !isColour) return;
          const value = isPaint ? node.value : numberOf(node.value);
          if (value === 0 || value === 0xffffff) return;
          const report = (messageId, data) => context.report({ node, messageId, data: { got, ...data } });
          if (ofPage().has(value)) report("page", { name: ofPage().get(value) });
          else if (!isPaint) return;
          else if (COATS.has(value)) report("coat", { name: COATS.get(value) });
          else if (first.has(value)) report("twice", { line: String(first.get(value)) });
          else first.set(value, node.loc.start.line);
        },
      };
    },
  ),

  "one-fact": rule(
    {
      typed: say(
        '"{{all}}" is a fact that lib/facts.ts already knows as {{name}}.',
        "The same number stood in up to five files. After a change, one forgotten place tells a recruiter something else.",
        "Write it as one text: {`${FACTS.{{name}}} integrations`}, with FACTS from @/lib/facts. In two pieces the letters move a little. Is it about something else? Use other words.",
      ),
      other: say(
        '"{{all}}" says {{said}}, but {{name}} in lib/facts.ts is {{real}}.',
        "The same fact stands on several pages. A recruiter who reads two numbers believes neither.",
        "Find out which one is true and correct the other: here, or in lib/facts.ts. Is it about something else? Use other words.",
      ),
    },
    (context) => {
      const isText = context.filename.endsWith(".md");
      // A test says by itself what it expects
      if (!isText && !/\/(app|components|hooks|lib)\//.test(context.filename)) return {};
      return texts((node, text) => {
        for (const { said, real, ...fact } of factsIn(text))
          if (isText ? said !== real : said === real)
            context.report({ node, messageId: isText ? "other" : "typed", data: { said, real, ...fact } });
      });
    },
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
  "important-reason": rule(
    {
      none: say(
        "This is an !important.",
        "It wins over everything, so the next change below it does nothing and nobody sees why. There were 27 in 13 files on 1 Jan 2027, and not one was needed.",
        "For less motion, and for the colours of a device, add the part to app/calm.css: it stands in no @layer, so it wins by itself. Does an engine write a style on the element? Let it write a variable that the style reads, like components/harbour/pier.ts. Otherwise write it after what it has to win over, or with the state it is about. Never make a selector heavier on purpose, with an id that is nowhere or a class said twice: that is !important under another name.",
      ),
    },
    (context) => ({
      Declaration(node) {
        if (node.important) context.report({ node, messageId: "none" });
      },
    }),
  ),

  "in-layer": rule(
    {
      outside: say(
        "This style stands in no @layer.",
        "It would win over every style of ours, whatever their selectors say, and nobody would see why.",
        "Put everything in this file inside @layer parts { … }. Only app/calm.css stands outside, because it has to win.",
      ),
      calm: say(
        "This part of app/calm.css stands in a @layer.",
        "Then it loses against the parts, and somebody who asked for less motion gets all of it.",
        "Take the @layer around it away.",
      ),
    },
    (context) => {
      const calm = context.filename.endsWith("/app/calm.css");
      return {
        StyleSheet({ children }) {
          for (const node of children) {
            if (!/^(Rule|Atrule)$/.test(node.type)) continue;
            const layered =
              node.type === "Atrule" &&
              node.name === "layer" &&
              (!node.block || /^(base|parts)$/.test(context.sourceCode.getText(node.prelude).trim()));
            if (layered === calm) context.report({ node, messageId: calm ? "calm" : "outside" });
          }
        },
      };
    },
  ),

  "one-name": rule(
    {
      twice: say(
        "{{name}} is given a value twice in this block (first in line {{line}}).",
        "Only the last one counts. Whoever changes the first one sees nothing happen.",
        "Keep the one that is meant.",
      ),
      pair: say(
        "{{name}} and {{other}} are two names for {{value}}.",
        "A change of one leaves half of the site behind, and nobody knows which name to use.",
        "Keep one name and use it everywhere. Are they really two things that are alike today? Say so by letting one read the other: {{name}}: var({{other}}).",
      ),
      hidden: say(
        "{{name}} is always there, so {{got}} never gets to its second value.",
        "Whoever changes that second value sees nothing happen. And if the name is ever misspelt, it hides the mistake.",
        "Write var({{name}}).",
      ),
      again: say(
        "{{got}}: the value for when {{name}} is missing is typed a second time (first in line {{line}}).",
        "The two places disagree as soon as someone changes one. The size of the chest stood like this in three lines.",
        "Give {{name}} that value once, at the top of the part, and write var({{name}}).",
      ),
    },
    (context) => {
      const { sourceCode } = context,
        spare = new Map(),
        values = new Map();
      return {
        Block(node) {
          const here = new Map();
          for (const d of node.children) {
            if (d.type !== "Declaration" || !d.property.startsWith("--")) continue;
            const name = d.property,
              line = here.get(name);
            if (line) context.report({ node: d, messageId: "twice", data: { name, line: String(line) } });
            here.set(name, d.loc.start.line);
          }
        },
        // The names by use, in :root. In the scales two steps may be alike: a corner of 16 is no space of 16.
        "Rule > Block > Declaration[property=/^--/]"(node) {
          const owner = sourceCode.getParent(sourceCode.getParent(node)),
            value = sourceCode.getText(node.value).trim();
          if (sourceCode.getText(owner.prelude).trim() !== ":root" || !/^(#|rgba?\(|color-mix\()/.test(value)) return;
          const name = node.property,
            other = values.get(value);
          if (other) context.report({ node, messageId: "pair", data: { name, other, value } });
          else values.set(value, name);
        },
        Declaration(node) {
          for (const [got, name] of sourceCode.getText(node.value).matchAll(/var\(\s*(--[\w-]+)\s*,/g))
            if (shared().has(name)) context.report({ node, messageId: "hidden", data: { got: `${got} …)`, name } });
          for (const [got, name, value] of sourceCode.getText(node.value).matchAll(/var\((--[\w-]+),\s*([^()]+)\)/g)) {
            // Only a real measure. 0, 1 and none say "nothing yet", and belong to the place where they stand.
            if (!/\d[a-z%]/.test(value)) continue;
            const first = spare.get(name);
            if (first && first !== node)
              context.report({ node, messageId: "again", data: { got, name, line: String(first.loc.start.line) } });
            else spare.set(name, node);
          }
        },
      };
    },
  ),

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
