/**
 * How tests are written here. A test that passes without looking is worse than no test: it says that all is well.
 * These rules see only tests/. A forgotten `await` is caught by @typescript-eslint/no-floating-promises.
 */
import { childrenOf, excused, isFunction, rule, say } from "./tree.mjs";

const some = (node, ask, skip = () => false) =>
  ask(node) || childrenOf(node).some((c) => !skip(c) && some(c, ask, skip));
/** The words of a.b.c: ["a", "b", "c"], also through calls, so expect(x).not.toBe() begins with expect */
const path = (n) =>
  n?.type === "Identifier"
    ? [n.name]
    : n?.type === "MemberExpression"
      ? [...path(n.object), n.computed ? "" : n.property.name]
      : n?.type === "CallExpression"
        ? path(n.callee)
        : n?.type === "AwaitExpression" || n?.type === "ChainExpression"
          ? path(n.argument ?? n.expression)
          : [""];
const words = (n) =>
  n?.type === "Literal" && typeof n.value === "string"
    ? n.value
    : n?.type === "TemplateLiteral"
      ? n.quasis.map((q) => q.value.cooked).join("…")
      : undefined;

/** test("…", …), test.only("…", …) and test.each(…)("…", …), but not test.use or test.beforeEach */
const isTest = (n) =>
  n.type === "CallExpression" &&
  ["test", "it"].includes(path(n.callee)[0]) &&
  path(n.callee)
    .slice(1)
    .every((w) => ["only", "skip", "fixme", "fail", "each", "todo"].includes(w)) &&
  words(n.arguments[0]) !== undefined &&
  n.arguments.some(isFunction);
const bodyOf = (test) => test.arguments.findLast(isFunction);
/** What runs inside the page is a script for the browser, and not a step of the test */
const IN_PAGE = ["evaluate", "evaluateAll", "evaluateHandle", "addInitScript", "waitForFunction"];
const inPage = (n) =>
  isFunction(n) && n.parent?.type === "CallExpression" && IN_PAGE.includes(path(n.parent.callee).at(-1));

/** Words that say what must be true. keyboardStaysInside and landsOn do, openMenu does not. */
const CLAIMS = new Set([
  "is",
  "are",
  "has",
  "lands",
  "stays",
  "shows",
  "says",
  "reaches",
  "goes",
  "ends",
  "until",
  "expect",
  "checks",
]);
const claims = (name) =>
  name
    .replace(/([A-Z])/g, " $1")
    .toLowerCase()
    .split(" ")
    .some((w) => CLAIMS.has(w));

/** Does this code look at a result? With expect, with an error of its own, or with a helper that does and says so. */
function checks(node, helpers, seen = new Set()) {
  return some(
    node,
    (n) => {
      if (n.type !== "CallExpression") return false;
      const [first, ...more] = path(n.callee);
      if (first === "expect") return true;
      if (more.length || !claims(first)) return false;
      // A helper from another file is trusted by its name, one from this file has to keep its word
      const own = helpers.get(first);
      if (!own) return true;
      if (seen.has(first)) return false;
      seen.add(first);
      return some(own, (m) => m.type === "ThrowStatement", inPage) || checks(own, helpers, seen);
    },
    inPage,
  );
}
/** Every function with a name in this file */
const helpersOf = (program) => {
  const all = new Map(),
    look = (n) => {
      if (n.type === "FunctionDeclaration" && n.id) all.set(n.id.name, n.body);
      if (n.type === "VariableDeclarator" && n.id.type === "Identifier" && isFunction(n.init))
        all.set(n.id.name, n.init.body);
      childrenOf(n).forEach(look);
    };
  look(program);
  return all;
};

/** Asks the page once, at a moment that may be too early */
const ONCE = [
  "isVisible",
  "isHidden",
  "isEnabled",
  "isDisabled",
  "isChecked",
  "textContent",
  "innerText",
  "inputValue",
  "getAttribute",
  "count",
  "allTextContents",
  "allInnerTexts",
];
const VAGUE = /\b(works?|working|correct(ly)?|proper(ly)?|as expected|renders?)\b/i,
  CODE = /\b[a-z]+[A-Z]\w*\b|\w\(\)|\.\w+-|\.tsx?\b/;

export const testRules = {
  "test-checks": rule(
    {
      nothing: say(
        "This test never looks at a result.",
        "It stays green whatever the page does.",
        "End with expect(…): what does the visitor see or get now? If a helper checks it, its name has to say so, like landsOn or openingIsGone, and it needs an expect inside.",
      ),
    },
    (context) => ({
      Program(program) {
        const helpers = helpersOf(program);
        some(program, (n) => {
          if (isTest(n) && !checks(bodyOf(n).body, helpers)) context.report({ node: n, messageId: "nothing" });
          return false;
        });
      },
    }),
  ),

  "test-waits": rule(
    {
      fixed: say(
        "This waits for a fixed time.",
        "Too short on a busy computer, and lost time on a quick one. The render farm's words failed like this (4eea581).",
        "Wait for what a visitor sees: await expect(…).toBeVisible(), or expect.poll(…). For parts that play for long, use playUntil from tests/e2e/site.ts.",
      ),
      quiet: say(
        "This waits until the network is quiet.",
        "Quiet says nothing about the page: a film keeps it busy, and a late part has not even asked yet.",
        "Wait for the part itself: await expect(…).toBeVisible().",
      ),
      once: say(
        "This asks the page once, maybe too early.",
        "The answer depends on how busy the computer is.",
        "Give expect the part itself, so it asks again until it is true: await expect(part).{{better}}.",
      ),
    },
    (context) => ({
      CallExpression(node) {
        const all = path(node.callee),
          last = all.at(-1);
        if (
          last === "waitForTimeout" ||
          (last === "setTimeout" && node.parent.type !== "MemberExpression" && all[0] !== "test")
        )
          context.report({ node, messageId: "fixed" });
        const asked =
          all.length === 1 &&
          all[0] === "expect" &&
          node.arguments[0]?.type === "AwaitExpression" &&
          node.arguments[0].argument.type === "CallExpression"
            ? path(node.arguments[0].argument.callee).at(-1)
            : "";
        if (ONCE.includes(asked))
          context.report({
            node,
            messageId: "once",
            data: {
              better:
                asked === "count"
                  ? "toHaveCount(…)"
                  : asked === "getAttribute"
                    ? "toHaveAttribute(…)"
                    : /ext/.test(asked)
                      ? "toHaveText(…)"
                      : asked === "inputValue"
                        ? "toHaveValue(…)"
                        : `toBe${asked.slice(2)}()`,
            },
          });
      },
      Literal(node) {
        if (node.value === "networkidle") context.report({ node, messageId: "quiet" });
      },
    }),
  ),

  "test-runs": rule(
    {
      only: say(
        "Only this test would run.",
        "All the others are left out without a word, and the push looks green.",
        "Take away .only. To run one test: bun run test:e2e and a word from its name.",
      ),
      skip: say(
        "This test is skipped, and nobody knows why.",
        "A skipped test protects nothing, and stays skipped for ever.",
        'Repair or delete it. If it cannot run somewhere, say when and why: test.skip(condition, "This machine has no …").',
      ),
    },
    (context) => ({
      CallExpression(node) {
        const all = path(node.callee),
          last = all.at(-1);
        if (!["test", "it", "describe"].includes(all[0]) || node.callee.type === "CallExpression") return;
        if (last === "only") context.report({ node, messageId: "only" });
        const why = words(node.arguments[1]) ?? "";
        if (["skip", "fixme", "fail", "todo", "skipIf"].includes(last) && why.split(/\s+/).length < 3)
          context.report({ node, messageId: "skip" });
      },
    }),
  ),

  "test-finds": rule(
    {
      inside: say(
        "This finds a part by the inside of the code: {{what}}.",
        "A visitor sees buttons, headings and words, not classes. A new class name breaks this test although the page is fine, and a button without a name goes unnoticed.",
        'Use getByRole("button", { name: "…" }), getByLabel or getByText. Is there no other way, as for a drawing? Write the reason above it: // by class: the boat is a drawing without words.',
      ),
    },
    (context) => {
      const look = (node) => {
        const text = words(node) ?? "",
          what = text.replace(/(["']).*?\1/g, "").match(/\.-?[_a-zA-Z][\w-]*|\[data-[\w-]+/)?.[0];
        if (what && !excused(context, node, "by class"))
          context.report({ node, messageId: "inside", data: { what: what.replace("[", "") } });
      };
      return {
        CallExpression(node) {
          if (
            path(node.callee).at(-1) === "locator" ||
            (path(node.callee).length === 1 && path(node.callee)[0] === "jumpTo")
          )
            node.arguments.filter((a) => words(a) !== undefined).forEach(look);
        },
      };
    },
  ),

  "test-no-way-out": rule(
    {
      way: say(
        "This {{what}} can end the test, or step over a check, without a word.",
        "When the page is broken in just the right way, nothing is checked and the test is green.",
        "Make both ways fail: throw an error, or write two tests. Is stepping over right? Write why above it: // on purpose: ships far apart cannot touch.",
      ),
    },
    (context) => {
      let helpers = new Map();
      const inTest = (node) => {
        for (let n = node.parent, from = node; n; from = n, n = n.parent) {
          if (inPage(from)) return false;
          if (isTest(n)) return true;
        }
        return false;
      };
      // It fails loudly when the branch itself throws. A throw deeper inside, under another if, may never run.
      const throws = (n) =>
        n.type === "ThrowStatement" || (n.type === "BlockStatement" && n.body.some((s) => s.type === "ThrowStatement"));
      const guards = (n) =>
        Boolean(n) &&
        !throws(n) &&
        (checks(n, helpers) ||
          some(n, (m) => ["ReturnStatement", "ContinueStatement", "BreakStatement"].includes(m.type), isFunction));
      const tell = (node, what) => {
        if (inTest(node) && !excused(context, node, "on purpose"))
          context.report({ node, messageId: "way", data: { what } });
      };
      return {
        Program(node) {
          helpers = helpersOf(node);
        },
        IfStatement(node) {
          if (guards(node.consequent) || guards(node.alternate)) tell(node, "if");
        },
        SwitchStatement(node) {
          if (node.cases.some((c) => checks(c, helpers))) tell(node, "switch");
        },
        ConditionalExpression(node) {
          if (checks(node.consequent, helpers) || checks(node.alternate, helpers)) tell(node, "choice");
        },
        LogicalExpression(node) {
          if (checks(node.right, helpers)) tell(node, node.operator);
        },
        CatchClause(node) {
          if (!some(node.body, (m) => m.type === "ThrowStatement", isFunction)) tell(node, "catch");
        },
        CallExpression(node) {
          if (path(node.callee).at(-1) === "catch" && isFunction(node.arguments[0])) tell(node, "catch");
        },
      };
    },
  ),

  "test-names": rule(
    {
      name: say(
        '"{{name}}" does not say what a visitor gets.',
        "When it fails, this name is the first thing the owner reads.",
        "{{fix}}",
      ),
    },
    (context) => ({
      CallExpression(node) {
        if (!isTest(node)) return;
        const name = words(node.arguments[0]);
        let whole = name;
        for (let n = node.parent; n; n = n.parent)
          if (n.type === "CallExpression" && path(n.callee).at(-1) === "describe")
            whole = `${words(n.arguments[0]) ?? ""} ${whole}`;
        const fix = /^(should|test|check|verify|it)\b/i.test(name)
          ? 'Say it as a fact, without should, test or check: "the menu closes with Escape".'
          : VAGUE.test(name)
            ? 'Say what happens, not that it works: "the resume opens from the menu".'
            : CODE.test(name)
              ? "Leave out names from the code. Say what someone on the page notices."
              : whole.trim().split(/\s+/).length < 3
                ? "Write a short sentence, at least three words with the name of its group."
                : "";
        if (fix) context.report({ node: node.arguments[0], messageId: "name", data: { name, fix } });
      },
    }),
  ),

  "test-steps": rule(
    {
      start: say(
        "This takes {{what}} straight from Playwright.",
        "Then a console error or a missing file goes unnoticed, and the visitor is another one than in the other tests.",
        'import { expect, test } from "./site".',
      ),
      outside: say(
        "This opens a whole address.",
        "It may be another server, or the real site.",
        'Open a path: page.goto("/blog").',
      ),
      scroll: say(
        "This scrolls by hand.",
        "Each hand-made way waits a little differently, and one of them jumped before the part was there.",
        "Use jumpTo(page, …), readDown(page) or backToTop(page) from tests/e2e/site.ts, or page.mouse.wheel to scroll like a visitor.",
      ),
    },
    (context) =>
      context.filename.endsWith("tests/e2e/site.ts")
        ? {}
        : {
            ImportDeclaration(node) {
              if (node.source.value !== "@playwright/test" || node.importKind === "type") return;
              for (const s of node.specifiers)
                if (["test", "expect"].includes(s.imported?.name) && s.importKind !== "type")
                  context.report({ node: s, messageId: "start", data: { what: s.imported.name } });
            },
            CallExpression(node) {
              const last = path(node.callee).at(-1);
              if (last === "goto" && /^https?:/.test(words(node.arguments[0]) ?? ""))
                context.report({ node, messageId: "outside" });
              if (["scrollIntoView", "scrollIntoViewIfNeeded", "scrollTo", "scrollBy"].includes(last))
                context.report({ node, messageId: "scroll" });
            },
          },
  ),
};
