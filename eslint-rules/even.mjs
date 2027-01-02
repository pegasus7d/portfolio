/** Each thing in the code is done in one way, and these rules keep it so. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { attribute, childrenOf, excused, rule, say } from "./tree.mjs";

const isFile = (context, name) => context.filename.endsWith(`/${name}`);

const { lines: LINES } = JSON.parse(readFileSync(new URL("../scripts/health/limits.json", import.meta.url), "utf8"));
/** How long a file may be: its own number in scripts/health/limits.json, or the one for its kind */
const fileSize = rule(
  {
    long: say(
      "This file has {{n}} lines, and {{most}} is the most it may have.",
      "world.ts grew to 816 lines and demos.css to 1,330, a few at a time, and nobody could find anything in them any more.",
      "Move one part with a job of its own into a file beside it, and import that. Never raise the number in scripts/health/limits.json: bun run honest stops it.",
    ),
  },
  (context) => {
    const file = path.relative(process.cwd(), context.filename).replaceAll(path.sep, "/");
    if (!/^(app|components|hooks|lib)\//.test(file)) return {};
    const check = (node) => {
      const n = context.sourceCode.text.trimEnd().split("\n").length,
        most = LINES[file] ?? LINES[file.endsWith(".css") ? "styles" : "code"];
      if (n > most) context.report({ node, messageId: "long", data: { n, most } });
    };
    return { Program: check, StyleSheet: check };
  },
);

const NO_TAILWIND = {
  back: say(
    "This brings Tailwind back ({{what}}).",
    "Every look was written in two ways until 1 Jan 2027, and where both spoke of the same thing one of them did nothing without a word. The owner decided: only our own CSS.",
    "Write it into the style file beside the part, with the names from app/names.css, such as var(--spacing-4).",
  ),
};
const TAILWIND = /tailwind/i;
export const evenCssRules = {
  "file-size": fileSize,
  "named-layer": rule(
    {
      typed: say(
        "Who lies on top is a number here (z-index: {{got}}).",
        "On 2 Jan 2027 there were -10, -1, 1, 2, 3 and 10 in 24 places. A number says nothing by itself, so the next one is always a bigger one.",
        "Use a name from app/names.css: var(--layer-behind), --layer-front or --layer-over inside one part, and --layer-bar, --layer-guide or --layer-menu for what lies over the whole page.",
      ),
    },
    (context) => ({
      Declaration(node) {
        const got = context.sourceCode.getText(node.value).trim();
        if (node.property === "z-index" && !/^(auto|inherit|var\(--layer-[\w-]+\))$/.test(got))
          context.report({ node, messageId: "typed", data: { got } });
      },
    }),
  ),
  "one-press": rule(
    {
      typed: say(
        "This gives way under a finger in its own way ({{got}}).",
        "On 2 Jan 2027 there were 0.95, 0.96 and 0.97, and half of them still moved for somebody who asked for less motion.",
        "Write transform: var(--press). It means no movement by itself when somebody wants less motion.",
      ),
      unseen: say(
        "A press only moves here, and no colour changes.",
        "With less motion nothing moves, and under a finger the small movement is hidden. Then nobody knows whether the press counted.",
        "Add background: var(--pressed), or another colour or a filter: brightness( ) for a card. Does another rule for the same press do that? Then write both together.",
      ),
    },
    (context) => ({
      Rule(node) {
        const { sourceCode } = context;
        if (!/:active/.test(sourceCode.getText(node.prelude))) return;
        const own = node.block.children.filter((n) => n.type === "Declaration"),
          moves = own.find((n) => /^(transform|scale)$/.test(n.property));
        if (!moves) return;
        const got = sourceCode.getText(moves.value).trim();
        if (got !== "var(--press)") context.report({ node: moves, messageId: "typed", data: { got } });
        else if (!own.some((n) => /^(background|color|filter)/.test(n.property)))
          context.report({ node: moves, messageId: "unseen" });
      },
    }),
  ),
  "lit-button": rule(
    {
      lit: say(
        "Words stand on filled {{name}} here, so this looks like the main button.",
        "Filled gold is the lamp that is on: it says what to do next. Every second thing that shines like it takes that away. Until 2 Jan 2027 chosen tabs did.",
        'Is it something to press? Use <Button look="main">. Is it chosen? var(--chosen). Is it a mark? var(--gold-wash) with words in var(--gold). A button inside the picture of a product says so in the line above: /* a picture: and the reason */',
      ),
    },
    (context) => {
      if (isFile(context, "components/ui/button.css")) return {};
      const { sourceCode } = context;
      return {
        Rule(node) {
          const own = node.block.children.filter((n) => n.type === "Declaration"),
            value = (n) => sourceCode.getText(n.value).trim();
          // A line, a lamp or the knob of a slider carries no words, and may be as gold as it likes
          if (!own.some((n) => /^(color|cursor|font|padding)/.test(n.property))) return;
          for (const n of own) {
            const name =
              /^background(-color)?$/.test(n.property) && /^var\(--(gold|gold-bright|action)\)$/.exec(value(n))?.[1];
            if (!name) continue;
            const line = n.loc.start.line;
            const said = sourceCode.comments.some(
              (c) =>
                c.loc.end.line >= line - 1 &&
                c.loc.end.line <= line &&
                /a picture:\s*\S+(\s+\S+){2,}/.test(sourceCode.getText(c)),
            );
            if (!said) context.report({ node: n, messageId: "lit", data: { name } });
          }
        },
      };
    },
  ),
  "word-colour": rule(
    {
      mixed: say(
        "The colour of these words is mixed by hand ({{got}}).",
        "On 2 Jan 2027 the words had twelve whites, and nobody could say what the difference meant.",
        "Use one of the four in app/names.css: var(--text-primary) for what matters, --text-soft to read, --text-quiet for what stands beside it, --text-muted for the smallest. Gold and links have names too.",
      ),
    },
    (context) => ({
      Declaration(node) {
        const got = context.sourceCode.getText(node.value).trim();
        // In @supports it only asks the browser what it can do
        if (context.sourceCode.getParent(node).type !== "Block") return;
        // The colour of a drawing is fill or stroke. A mix of its own colour, as in a field one writes in, follows its words
        if (
          /^(color|-webkit-text-fill-color)$/.test(node.property) &&
          /color-mix|rgba?\(|hsl|#[\da-f]{3}/i.test(got) &&
          !/currentcolor/i.test(got)
        )
          context.report({ node, messageId: "mixed", data: { got } });
      },
    }),
  ),
  "own-css-only": rule(NO_TAILWIND, (context) => ({
    Atrule(node) {
      if (
        /^(apply|theme|tailwind|utility|variant|custom-variant|source|plugin|config|reference)$/.test(node.name) ||
        (node.name === "import" && TAILWIND.test(context.sourceCode.getText(node)))
      )
        context.report({ node, messageId: "back", data: { what: `@${node.name}` } });
    },
  })),
};
export const evenRules = {
  "file-size": fileSize,
  "own-css-only": rule(NO_TAILWIND, (context) => ({
    "ImportDeclaration, ImportExpression"({ source }) {
      if (TAILWIND.test(source.value ?? ""))
        context.report({ node: source, messageId: "back", data: { what: source.value } });
    },
  })),

  "one-button": rule(
    {
      bare: say(
        "This is a button made by hand.",
        "There were 14 looks of buttons on 2 Jan 2027. Four copies of the gold line differed a little each, play and pause had five looks, and half of them did not answer the mouse.",
        'Use <Button look="…"> from @/components/ui/Button: main for the one thing to do, second for what else, line to open or play more, round for only a sign. A row where one is chosen is <Choices>, something folded away is <Fold>.',
      ),
      looks: say(
        "This takes the look of a button by its class ({{name}}).",
        "Then it has the colours and not the rest: the press, the busy state, the keyboard.",
        'Use <Button look="…">. With href it is a link.',
      ),
      arrow: say(
        "This main button has an arrow.",
        "The owner decided on 2 Jan 2027: the lamp is enough, its words say where it leads.",
        "Take the arrow away.",
      ),
      own: say(
        "This button has a look of its own and does not say why.",
        "Each look of its own is one more that has to answer the mouse, the keyboard and the finger by itself.",
        "Take one of the looks in components/ui/Button.tsx. Is it truly something else, such as a port on the map? Then say so in the line above: // own look: and the reason.",
      ),
    },
    (context) => {
      if (/\/components\/(ui|stageshow\/kit)\//.test(context.filename)) return {};
      return {
        JSXOpeningElement(node) {
          if (node.name.name === "button") context.report({ node, messageId: "bare" });
          const look = attribute(node, "look")?.value?.value;
          if (node.name.name === "Button" && look === "own" && !excused(context, node, "own look"))
            context.report({ node, messageId: "own" });
          if (
            node.name.name === "Button" &&
            look === "main" &&
            /→|&rarr;/.test(context.sourceCode.getText(node.parent))
          )
            context.report({ node, messageId: "arrow" });
        },
        "JSXAttribute[name.name='className'] Literal"(node) {
          const name = String(node.value)
            .split(/\s+/)
            .find((n) => /^btn(-|$)/.test(n));
          if (name) context.report({ node, messageId: "looks", data: { name } });
        },
      };
    },
  ),

  "one-lamp": rule(
    {
      two: say(
        "Two main buttons stand here at the same time (the first in line {{line}}).",
        "The filled gold is the lamp that is on: it says what to do next. Two of them say nothing.",
        'Keep the one that matters most. The other gets look="second", or look="line" when it opens or plays more.',
      ),
    },
    (context) => {
      const lit = [];
      /** Both are drawn at once: the smallest thing around both is a part of the page, and not a choice between them */
      const together = (a, b) => {
        let around = b.parent;
        while (around && !(around.range[0] <= a.range[0] && a.range[1] <= around.range[1])) around = around.parent;
        return /^JSX(Element|Fragment)$/.test(around?.type);
      };
      return {
        JSXOpeningElement(node) {
          if (node.name.name !== "Button" || attribute(node, "look")?.value?.value !== "main") return;
          const first = lit.find((one) => together(one, node));
          if (first) context.report({ node, messageId: "two", data: { line: first.loc.start.line } });
          lit.push(node);
        },
      };
    },
  ),

  "link-words": rule(
    {
      typed: say(
        "The words of this link are typed by hand ({{words}}).",
        "One project page had five names until 2 Jan 2027: How I built it, How I built this, Try it, Try the demo and See the project. Nobody could know that they lead to the same place.",
        "Take them from LEADS in lib/links.ts. A new destination gets one line there. Is it a name and not an invitation, such as the name of the site? Then say so in the line above: // own words: and the reason.",
      ),
    },
    (context) => {
      const text = (n) => context.sourceCode.getText(n);
      /** The typed words in a part of the page, each with the part they stand in */
      const typed = (node, holder = node) =>
        node.type === "JSXText" || (node.type === "Literal" && typeof node.value === "string")
          ? /[a-z]{2}/i.test(node.value.replaceAll(/&\w+;/g, ""))
            ? [{ node, holder }]
            : []
          : childrenOf(node)
              .filter((n) => !/^JSX(Opening|Closing)Element$/.test(n.type))
              .flatMap((n) => typed(n, node.type === "JSXElement" ? node : holder));
      return {
        JSXElement(link) {
          const href = attribute(link.openingElement, "href")?.value;
          // Only pages of this site. Another site, a file or a mail has its own words
          if (!href || !/^(\{[`"'])?["']?\//.test(text(href)) || excused(context, link, "own words")) return;
          const card = /<(h\d|p|div|small)\b/.test(text(link));
          for (const { node, holder } of typed(link)) {
            // In a card only the line with the arrow invites. Everything else tells what the page is about
            const row = holder.parent === link || holder === link ? holder : holder.parent;
            if (!card || (row !== link && /→|&rarr;/.test(text(row))))
              context.report({ node, messageId: "typed", data: { words: String(node.value).trim() } });
          }
        },
      };
    },
  ),

  "busy-button": rule(
    {
      off: say(
        "This button is switched off with {{how}}.",
        "The browser takes the keyboard away from a disabled button, so someone without a mouse has to start at the top again. Four demos did that until 1 Jan 2027.",
        "Use <Button busy={…}> from @/components/ui/Button: a press does nothing, and the keyboard stays. Can nobody stand on the button when it goes off? Then disabled may stay, with the reason on the line above it: // off for now: and the reason.",
      ),
    },
    (context) => {
      if (isFile(context, "components/ui/Button.tsx")) return {};
      return {
        JSXOpeningElement(node) {
          if (!/^[bB]utton$/.test(node.name.name ?? "")) return;
          const disabled = attribute(node, "disabled"),
            byHand = attribute(node, "aria-disabled");
          if (disabled && !excused(context, disabled, "off for now"))
            context.report({ node: disabled, messageId: "off", data: { how: "disabled" } });
          if (byHand) context.report({ node: byHand, messageId: "off", data: { how: "aria-disabled by hand" } });
        },
      };
    },
  ),

  "one-fold": rule(
    {
      own: say(
        "This is a <details> of its own.",
        "There were seven on 1 Jan 2027 with four different looks, and two of those looks were the same one written twice.",
        'Use <Fold look="gold" title="…"> from @/components/ui/Fold, or look="words" for a longer version of what stands above it. Does a box around it give it a look? Then look="own", with a class in the style file of that box.',
      ),
    },
    (context) =>
      isFile(context, "components/ui/Fold.tsx")
        ? {}
        : { "JSXOpeningElement[name.name='details']": (node) => context.report({ node, messageId: "own" }) },
  ),
};
