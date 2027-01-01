/** Reads our files as pieces that can be compared: the shape of each function, and the plain steps of code and styles. */
import { globSync, readFileSync } from "node:fs";
import ts from "typescript";

const files = (pattern) =>
  globSync(pattern)
    .filter((f) => !f.startsWith("components/stageshow/kit/") && !f.endsWith(".d.ts"))
    .sort()
    .map((file) => ({ file, text: readFileSync(file, "utf8") }));
const code = files("{app,components,hooks,lib,tests,scripts,eslint-rules}/**/*.{ts,tsx,mjs}").map((f) => ({
  ...f,
  tree: ts.createSourceFile(f.file, f.text, ts.ScriptTarget.Latest, true),
}));
const styles = files("{app,components}/**/*.css");

const isFunction = (n) =>
  (ts.isFunctionDeclaration(n) || ts.isArrowFunction(n) || ts.isFunctionExpression(n) || ts.isMethodDeclaration(n)) &&
  n.body;
const lineAt = (tree, at) => tree.getLineAndCharacterOfPosition(at).line + 1;

/** The names at the top of a file, with the part of the file that belongs to each: a function, a constant, a class */
function topNames({ tree }) {
  return tree.statements.flatMap((s) => {
    const open = Boolean(s.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)),
      place = { from: s.getStart(), to: s.end, open, node: s };
    if ((ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s)) && s.name) return [{ ...place, name: s.name.text }];
    if (ts.isVariableStatement(s))
      return s.declarationList.declarations
        .filter((d) => ts.isIdentifier(d.name))
        .map((d, i) => ({
          ...place,
          from: i ? d.getStart() : place.from,
          to: d.end,
          name: d.name.text,
          value: d.initializer,
        }));
    return [];
  });
}

/** The names of tests. The code of a test stands inside test("…", …), so its name is the best one for a place in it. */
function testNames(tree) {
  const found = [],
    look = (n) => {
      if (
        ts.isCallExpression(n) &&
        /^(test|describe)\b/.test(n.expression.getText()) &&
        n.arguments[0] &&
        (ts.isStringLiteralLike(n.arguments[0]) || ts.isTemplateExpression(n.arguments[0]))
      )
        found.push({ from: n.getStart(), to: n.end, name: n.arguments[0].getText().slice(1, -1), open: false });
      ts.forEachChild(n, look);
    };
  look(tree);
  return found;
}
/** Gives the name that a place in this file belongs to. The innermost test comes last in the list. */
function namer(tree) {
  const tops = topNames({ tree }),
    tests = testNames(tree),
    holds = (at) => (t) => t.from <= at && at < t.to;
  return (at) => tops.find(holds(at)) ?? tests.findLast(holds(at));
}

/**
 * The shape of a function: what it does, in order, with every name that was made up in this file, every text and every
 * number taken out. What it asks of others stays, like useState, ResizeObserver, .observe or <button>, because that says
 * what it does. Types do nothing, so they do not count.
 */
function shapeOf(fn, own) {
  const names = new Map(),
    out = [];
  const look = (n) => {
    if (ts.isTypeNode(n) || ts.isTypeParameterDeclaration(n) || n.kind === ts.SyntaxKind.ExportKeyword) return;
    // { return x; } and x are the same thing
    if (
      ts.isBlock(n) &&
      n.statements.length === 1 &&
      ts.isReturnStatement(n.statements[0]) &&
      n.statements[0].expression &&
      isFunction(n.parent)
    ) {
      look(n.statements[0].expression);
      return;
    }
    if (ts.isAsExpression(n) || ts.isNonNullExpression(n) || ts.isParenthesizedExpression(n)) {
      look(n.expression);
      return;
    }
    if (ts.isIdentifier(n)) {
      if (ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) out.push(`.${n.text}`);
      else if (
        !own.has(n.text) ||
        ts.isJsxAttribute(n.parent) ||
        (ts.isPropertyAssignment(n.parent) && n.parent.name === n)
      )
        out.push(n.text);
      else {
        if (!names.has(n.text)) names.set(n.text, `name${names.size}`);
        out.push(names.get(n.text));
      }
    } else
      out.push(
        ts.isStringLiteralLike(n) || ts.isJsxText(n)
          ? "text"
          : ts.isNumericLiteral(n)
            ? "number"
            : ts.SyntaxKind[n.kind],
      );
    ts.forEachChild(n, look);
  };
  fn.parameters.forEach(look);
  look(fn.body);
  return out;
}

/** Every name that is made up in this file. The others come from an import, the browser or the language. */
function ownNames(tree) {
  const own = new Set(),
    look = (n) => {
      if (
        (ts.isVariableDeclaration(n) ||
          ts.isParameter(n) ||
          ts.isBindingElement(n) ||
          ts.isFunctionDeclaration(n) ||
          ts.isClassDeclaration(n)) &&
        n.name &&
        ts.isIdentifier(n.name)
      )
        own.add(n.name.text);
      ts.forEachChild(n, look);
    };
  look(tree);
  return own;
}

export const functions = code.flatMap(({ file, tree }) => {
  const nameAt = namer(tree),
    own = ownNames(tree),
    found = [];
  const look = (n) => {
    if (isFunction(n)) {
      const from = n.getStart(),
        shape = shapeOf(n, own),
        top = nameAt(from);
      found.push({
        file,
        from,
        to: n.end,
        line: lineAt(tree, from),
        last: lineAt(tree, n.end),
        size: shape.length,
        shape: shape.join(" "),
        top: top?.name ?? "",
        open: Boolean(top?.open),
        whole: n === top?.node || n === top?.value,
      });
    }
    ts.forEachChild(n, look);
  };
  look(tree);
  return found;
});

/** Code as a row of words and signs, without spaces, comments and imports. Numbers count as the same. */
export const codeRows = code.map(({ file, text, tree }) => {
  const nameAt = namer(tree),
    row = [];
  const look = (n) => {
    if (ts.isImportDeclaration(n) || ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n))
      return;
    const parts = n.getChildren(tree);
    if (parts.length) {
      parts.forEach(look);
      return;
    }
    if (n.kind === ts.SyntaxKind.EndOfFileToken || n.end <= n.getStart()) return;
    const at = n.getStart(),
      top = nameAt(at);
    row.push({
      is: ts.isNumericLiteral(n) ? "0" : text.slice(at, n.end),
      from: at,
      line: lineAt(tree, at),
      top: top?.name ?? "",
      open: Boolean(top?.open),
    });
  };
  look(tree);
  return { file, row };
});

/** A style file as a row of settings, like "color: red", each with the selector it stands under. The selectors may differ. */
export const styleRows = styles.map(({ file, text }) => {
  const plain = text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " ")),
    row = [],
    open = [];
  let from = 0,
    line = 1,
    start = 1;
  const keep = (to) => {
    const one = plain.slice(from, to).trim();
    if (/^[\w-]+\s*:/.test(one) && open.length && open.find((o) => !o.startsWith("@layer")) !== ":root")
      row.push({
        is: one.replace(/\s+/g, " ").replace(/\s*([:,])\s*/g, "$1"),
        line: start,
        top: open.findLast((o) => !o.startsWith("@")) ?? open[0],
        open: false,
      });
  };
  for (let i = 0; i < plain.length; i++) {
    const sign = plain[i];
    if (sign === "\n") line++;
    if (sign === "{") {
      open.push(plain.slice(from, i).trim().replace(/\s+/g, " "));
      from = i + 1;
      start = line;
    } else if (sign === "}") {
      keep(i);
      open.pop();
      from = i + 1;
      start = line;
    } else if (sign === ";" && !/\([^)]*$/.test(plain.slice(from, i))) {
      keep(i);
      from = i + 1;
      start = line;
    } else if (!plain.slice(from, i + 1).trim()) start = line;
  }
  return { file, row };
});

/** Everything that these files offer, with the first sentence of the comment above it. Types are left out. */
const offers = (isPlace) =>
  code
    .filter((f) => isPlace(f.file))
    .flatMap((f) =>
      topNames(f)
        .filter((t) => t.open)
        .map(({ name, node }) => {
          const said = ts
            .getJSDocCommentsAndTags(node)
            .map((c) => ts.getTextOfJSDocComment(c.comment) ?? "")
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();
          return { name, file: f.file, says: said.match(/^.*?[.!?](?= [A-Z]|$)/)?.[0] ?? said };
        }),
    );
/** A file in tests/ that is not a test itself, like tests/e2e/site.ts */
export const isTestHelper = (file) => file.startsWith("tests/") && !/\.(test|e2e)\.ts$/.test(file);
export const forSite = offers((file) =>
  ["lib/", "hooks/", "components/ui/", "components/icons.tsx"].some((s) => file.startsWith(s)),
);
export const forTests = offers(isTestHelper);
