/** How a file is put together: its imports, its lists, what a condition may show, and where an engine gets its elements. */
import path from "node:path";
import ts from "typescript";
import { ROOT } from "./imports.mjs";
import { childrenOf, excused, isFunction, rule, say } from "./tree.mjs";

const KINDS = ["the order of the layers", "packages", "@/ for other folders", "./ for this folder", "styles"];
const kindOf = (name) => {
  if (name === "./layers.css") return 0; // Before every other style, or the reset wins over our parts
  return name.endsWith(".css") ? 4 : name.startsWith("@/") ? 2 : name.startsWith(".") ? 3 : 1;
};
/** The one way to write an import of our own: ./ for this folder and what lies in it, @/ for everything else */
function pathFor(file, name) {
  if (!name.startsWith(".") && !name.startsWith("@/")) return name;
  const here = path.dirname(file),
    target = name.startsWith("@/") ? path.join(ROOT, name.slice(2)) : path.resolve(here, name),
    near = path.relative(here, target);
  // At the top of the project every folder is another folder
  return near.startsWith("..") || (here === ROOT && near.includes("/"))
    ? `@/${path.relative(ROOT, target)}`
    : `./${near}`;
}

/** The list that a function goes through: a in a.map((x, i) => …), and in Array.from(a, (x, i) => …) */
const listOf = (fn) => {
  const call = fn.parent,
    name = call?.type === "CallExpression" && call.callee.type === "MemberExpression" ? call.callee.property.name : "";
  if (name === "from" && call.callee.object.name === "Array" && call.arguments[1] === fn) return call.arguments[0];
  return ["map", "flatMap"].includes(name) && call.arguments[0] === fn ? call.callee.object : undefined;
};
/** Written down in the code, so it is the same each time: [1, 2], { length: 5 }, DOTS or CHART.ports */
const isFixed = (list) => {
  while (list.type === "MemberExpression" || list.type === "TSAsExpression")
    list = list.type === "MemberExpression" ? list.object : list.expression;
  return (
    list.type === "ArrayExpression" ||
    list.type === "ObjectExpression" ||
    (list.type === "Identifier" && /^[A-Z][A-Z\d_]+$/.test(list.name)) ||
    (list.type === "CallExpression" &&
      list.callee.type === "MemberExpression" &&
      list.callee.object.name === "Array" &&
      isFixed(list.arguments[0]))
  );
};

const isEngine = (file) => /\/(components|lib)\/.*\.ts$/.test(file) && !/(^|\/)use[A-Z]\w*\.ts$/.test(file);
const SEARCH_ONE = ["querySelector", "getElementById"],
  SEARCH_ALL = ["querySelectorAll", "getElementsByClassName", "getElementsByTagName"];
/** document.querySelector(…), and the same with a ! or a type behind it */
const searches = (n, names) => {
  while (["TSAsExpression", "TSNonNullExpression", "ChainExpression"].includes(n?.type)) n = n.expression;
  return (
    n?.type === "CallExpression" &&
    n.callee.type === "MemberExpression" &&
    n.callee.object.name === "document" &&
    names.includes(n.callee.property.name)
  );
};

/** Asks the browser where something is or how large. After a style was written it has to lay out the page to answer. */
const SIZES = [
  "offsetWidth",
  "offsetHeight",
  "offsetTop",
  "offsetLeft",
  "offsetParent",
  "clientWidth",
  "clientHeight",
  "scrollWidth",
  "scrollHeight",
];
const asks = (n) =>
  n.type === "MemberExpression" &&
  !n.computed &&
  (SIZES.includes(n.property.name) ||
    (n.property.name === "getBoundingClientRect" && n.parent.type === "CallExpression"));
const isStyle = (n) =>
  n?.type === "MemberExpression" && n.object.type === "MemberExpression" && n.object.property.name === "style";
/** Writes a style that can move something. A variable such as --beam-x does not say what it does, so it does not count. */
const writes = (n) =>
  (n.type === "AssignmentExpression" && isStyle(n.left)) ||
  (n.type === "AssignmentExpression" &&
    n.left.type === "MemberExpression" &&
    ["textContent", "innerHTML", "className"].includes(n.left.property.name));
const LOOPS = /^(For|ForOf|ForIn|While|DoWhile)Statement$/;
/** A function that a list calls at once, as in list.forEach(…), belongs to the step it stands in */
const runsAtOnce = (fn) =>
  fn.parent.type === "CallExpression" &&
  fn.parent.callee.type === "MemberExpression" &&
  ["forEach", "map", "flatMap", "filter", "some", "every", "find"].includes(fn.parent.callee.property.name) &&
  fn.parent.arguments[0] === fn;

export const partRules = {
  "read-before-write": rule(
    {
      late: say(
        "This asks for a size or a place after a style was written.",
        "The browser then has to lay out the whole page again at once, on every frame. Phones lost frames to this in the opening (fixed in eb3645b), and later in the names over the ships.",
        "First read everything, then write. In a loop, read all sizes before the loop starts, or let a ResizeObserver keep them, as in components/harbour/pier.ts.",
      ),
    },
    (context) => {
      if (!isEngine(context.filename)) return {};
      const check = (body) => {
        const found = [],
          look = (n, loop) => {
            if (asks(n)) found.push({ n, loop, read: true });
            if (writes(n)) found.push({ n, loop, read: false });
            const inside = LOOPS.test(n.type) || (isFunction(n) && n !== body && runsAtOnce(n)) ? n : loop;
            for (const c of childrenOf(n)) if (!isFunction(c) || runsAtOnce(c)) look(c, inside);
          };
        look(body);
        const wrote = found.filter((f) => !f.read),
          within = (n, loop) => n.range[0] >= loop.range[0] && n.range[1] <= loop.range[1];
        for (const { n, loop } of found.filter((f) => f.read)) {
          // The next turn of the loop reads after this one has written
          if (wrote.some((w) => w.n.range[1] <= n.range[0] || (loop && within(w.n, loop))))
            context.report({ node: n, messageId: "late" });
        }
      };
      const each = (fn) => {
        if (!runsAtOnce(fn)) check(fn.body);
      };
      return { FunctionDeclaration: each, FunctionExpression: each, ArrowFunctionExpression: each };
    },
  ),

  "import-order": rule(
    {
      order: say(
        "This import stands in the wrong place: {{late}} come after {{early}}.",
        "With one order everybody finds an import at once, and two branches that add one do not get in each other's way. Styles come last, because a later style wins.",
        "Packages first, then @/, then ./, then styles. `bun run lint:fix` does it.",
      ),
      path: say(
        'Write this import as "{{want}}".',
        "With several ways to write it, a search for who uses a file misses some. A path with ../ breaks when a file moves.",
        "./ for this folder and what lies in it, @/ for everything else. `bun run lint:fix` does it.",
      ),
    },
    (context) => {
      const code = context.sourceCode,
        file = context.filename;
      const look = ({ source }) => {
        if (typeof source?.value !== "string") return;
        const want = pathFor(file, source.value);
        if (want !== source.value)
          context.report({
            node: source,
            messageId: "path",
            data: { want },
            fix: (fixer) => fixer.replaceText(source, `"${want}"`),
          });
      };
      return {
        ImportDeclaration: look,
        ExportNamedDeclaration: look,
        ExportAllDeclaration: look,
        ImportExpression: look,
        Program(program) {
          const all = program.body.filter((n) => n.type === "ImportDeclaration"),
            rank = (n) => kindOf(pathFor(file, n.source.value)),
            wrong = all.findIndex((n, i) => i > 0 && rank(n) < rank(all[i - 1]));
          if (wrong < 0) return;
          const from = program.body.indexOf(all[0]),
            together = program.body.slice(from, from + all.length).every((n) => n.type === "ImportDeclaration");
          // A comment above an import moves with it. What stands above the first one belongs to the file.
          const partOf = (n, i) =>
            code.text.slice(
              i
                ? Math.min(
                    n.range[0],
                    ...code
                      .getCommentsBefore(n)
                      .filter((c) => c.range[0] > all[i - 1].range[1] && c.loc.start.line > all[i - 1].loc.end.line)
                      .map((c) => c.range[0]),
                  )
                : n.range[0],
              endOf(n),
            );
          const endOf = (n) =>
            Math.max(
              n.range[1],
              ...code
                .getCommentsAfter(n)
                .filter((c) => c.loc.start.line === n.loc.end.line)
                .map((c) => c.range[1]),
            );
          context.report({
            node: all[wrong],
            messageId: "order",
            data: { late: KINDS[rank(all[wrong - 1])], early: KINDS[rank(all[wrong])] },
            fix: together
              ? (fixer) =>
                  fixer.replaceTextRange(
                    [all[0].range[0], endOf(all.at(-1))],
                    all
                      .map((n, i) => [rank(n), partOf(n, i)])
                      .sort((a, b) => a[0] - b[0])
                      .map(([, text]) => text)
                      .join("\n"),
                  )
              : undefined,
          });
        },
      };
    },
    { fixable: "code" },
  ),

  "steady-keys": rule(
    {
      index: say(
        "The place in the list is used as the key of something that can move.",
        "React then mixes up the parts when one is added, removed or moved: the wrong one keeps its words, its focus or its animation.",
        "Use what belongs to the part itself, like its name or id. A list that never changes order or length may keep it: write it in capitals, use Array.from({ length }), or say why above it: // never changes: the words of one sentence.",
      ),
    },
    (context) => ({
      "JSXAttribute[name.name='key'][value.type='JSXExpressionContainer']"(node) {
        const { expression } = node.value,
          parts = expression.type === "TemplateLiteral" ? expression.expressions : [expression];
        if (!parts.length || parts.some((p) => p.type !== "Identifier")) return;
        for (let fn = node.parent; fn; fn = fn.parent) {
          const list = isFunction(fn) ? listOf(fn) : undefined,
            index = fn.params?.[1]?.name;
          if (!list || !index || !parts.some((p) => p.name === index)) continue;
          // Together with something of its own the key is fine
          if (
            parts.some((p) => p.name !== index) ||
            isFixed(list) ||
            excused(context, node, "never changes") ||
            excused(context, fn.parent, "never changes")
          )
            return;
          context.report({ node, messageId: "index" });
        }
      },
    }),
  ),

  "no-zero-shown": rule(
    {
      zero: say(
        "When this number is 0, the page shows a 0.",
        "React leaves out false, but it writes a number. The visitor sees a lonely 0 where nothing should be.",
        "Ask a question that is true or false: {list.length > 0 && …}.",
      ),
    },
    (context) => {
      const { parserServices } = context.sourceCode,
        types = parserServices?.program ? parserServices.program.getTypeChecker() : undefined;
      const isNumber = (n) => {
        if (types) {
          const type = types.getTypeAtLocation(parserServices.esTreeNodeToTSNodeMap.get(n));
          // Children may be a number, and then it is meant to be shown
          return (
            type.aliasSymbol?.name !== "ReactNode" &&
            !(type.isUnion() && type.types.some((t) => t.getProperty("props"))) &&
            (type.isUnion() ? type.types : [type]).some((t) =>
              t.isNumberLiteral() ? t.value === 0 : t.flags & ts.TypeFlags.NumberLike,
            )
          );
        }
        if (n.type === "LogicalExpression") return isNumber(n.left) || isNumber(n.right);
        return n.type === "MemberExpression" && ["length", "size"].includes(n.property.name);
      };
      return {
        "LogicalExpression[operator='&&']"(node) {
          const inPage =
            node.parent.type === "JSXExpressionContainer" && /^JSX(Element|Fragment)$/.test(node.parent.parent.type);
          if ((inPage || /^JSX(Element|Fragment)$/.test(node.right.type)) && isNumber(node.left))
            context.report({ node: node.left, messageId: "zero" });
        },
      };
    },
  ),

  "engine-is-given": rule(
    {
      all: say(
        "This engine collects its elements from the whole document.",
        "It then finds parts that React has not taken over yet and writes a style on them. The server and the browser no longer agree, and React complains or builds the part again. The light on the boxes did this until 1 Jan 2027.",
        "Let each component hand over its element when it is ready, in an effect, as Lit.tsx does with readyToBeLit().",
      ),
      one: say(
        "This engine looks up {{name}} in the whole document and changes it.",
        "The component that owns it does not know, so React can overwrite it, or not have it ready yet.",
        "Let the component hand over its element, or set a variable on the element that this engine was given. Reading where something is, is fine. Is React surely ready by then? Say why above it: // on purpose: only after a visitor moved.",
      ),
    },
    (context) => {
      if (!isEngine(context.filename)) return {};
      const changed = (n) => {
        let up = n.parent,
          last = n,
          names = [];
        while (up?.type === "MemberExpression" && up.object === last) {
          names.push(up.property.name);
          last = up;
          up = up.parent?.type === "ChainExpression" ? up.parent : up.parent;
        }
        if (up?.type === "ChainExpression") {
          last = up;
          up = up.parent;
        }
        if (up?.type === "AssignmentExpression" && up.left === last && names.length) return true;
        return (
          up?.type === "CallExpression" &&
          up.callee === last &&
          (["setAttribute", "removeAttribute", "toggleAttribute", "append", "replaceChildren", "remove"].includes(
            names.at(-1),
          ) ||
            ["classList", "style"].includes(names.at(-2)))
        );
      };
      return {
        CallExpression(node) {
          if (searches(node, SEARCH_ALL)) context.report({ node, messageId: "all" });
          if (searches(node, SEARCH_ONE) && changed(node) && !excused(context, node, "on purpose"))
            context.report({ node, messageId: "one", data: { name: context.sourceCode.getText(node.arguments[0]) } });
        },
        VariableDeclarator(node) {
          if (!searches(node.init, SEARCH_ONE) || node.id.type !== "Identifier") return;
          const use = context.sourceCode.getDeclaredVariables(node)[0]?.references.find((r) => changed(r.identifier));
          if (use && !excused(context, node, "on purpose"))
            context.report({ node: use.identifier, messageId: "one", data: { name: node.id.name } });
        },
      };
    },
  ),
};
