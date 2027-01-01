/** Dead parts inside a file: names that are never used, code that can never run, and conditions that are always the same. */
import ts from "typescript";
import { resolve } from "../../eslint-rules/imports.mjs";
import path from "node:path";
import { code, lineOf, walk } from "./read.mjs";

const byFile = new Map(code.map((f) => [path.resolve(f.file), f]));
/** What a `const` at the top of a file is set to. A `let` may change, so it is never judged. */
const fixed = new Map(
  code.map(({ file, tree }) => [
    file,
    new Map(
      tree.statements
        .filter((s) => ts.isVariableStatement(s) && s.declarationList.flags & ts.NodeFlags.Const)
        .flatMap((s) => s.declarationList.declarations)
        .filter((d) => ts.isIdentifier(d.name) && d.initializer)
        .map((d) => [d.name.text, d.initializer]),
    ),
  ]),
);
/** Names that a function or block in this file gives a second meaning, so they cannot be judged by their name alone */
const reused = new Map(
  code.map(({ file, tree }) => {
    const seen = new Map();
    walk(tree, (n) => {
      if ((ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isBindingElement(n)) && ts.isIdentifier(n.name))
        seen.set(n.name.text, (seen.get(n.name.text) ?? 0) + 1);
    });
    return [file, seen];
  }),
);

const UNKNOWN = Symbol("depends on something");
/** The value of an expression, if it is the same every time */
function valueOf(node, file, depth = 0) {
  if (depth > 5) return UNKNOWN;
  const next = (n) => valueOf(n, file, depth + 1);
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) return next(node.expression);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) {
    const v = next(node.operand);
    return v === UNKNOWN ? v : !v;
  }
  if (ts.isBinaryExpression(node)) {
    const a = next(node.left),
      b = next(node.right),
      sign = node.operatorToken.kind;
    if (sign === ts.SyntaxKind.AmpersandAmpersandToken)
      return a !== UNKNOWN ? (a ? b : a) : b !== UNKNOWN && !b ? b : UNKNOWN;
    if (sign === ts.SyntaxKind.BarBarToken) return a !== UNKNOWN ? (a ? a : b) : b !== UNKNOWN && b ? b : UNKNOWN;
    if (a === UNKNOWN || b === UNKNOWN) return UNKNOWN;
    if (sign === ts.SyntaxKind.EqualsEqualsEqualsToken) return a === b;
    if (sign === ts.SyntaxKind.ExclamationEqualsEqualsToken) return a !== b;
    if (sign === ts.SyntaxKind.GreaterThanToken) return a > b;
    if (sign === ts.SyntaxKind.LessThanToken) return a < b;
    return UNKNOWN;
  }
  if (!ts.isIdentifier(node)) return UNKNOWN;
  const home = fixed.get(file)?.get(node.text);
  if (home) return reused.get(file).get(node.text) === 1 ? next(home) : UNKNOWN;
  // A setting from another file: import { SHOW_BLOG } from "@/lib/settings"
  for (const s of byFile.get(path.resolve(file)).tree.statements) {
    if (!ts.isImportDeclaration(s) || reused.get(file).has(node.text)) continue;
    const named = s.importClause?.namedBindings,
      one = named && ts.isNamedImports(named) && named.elements.find((e) => e.name.text === node.text);
    const from = one && byFile.get(resolve(path.resolve(file), s.moduleSpecifier.text)),
      value = from && fixed.get(from.file).get((one.propertyName ?? one.name).text);
    if (value) return valueOf(value, from.file, depth + 1);
  }
  return UNKNOWN;
}

const short = (node) => {
  const t = node.getText().replace(/\s+/g, " ");
  return t.length > 50 ? `${t.slice(0, 50)}…` : t;
};
const isShown = (name) => /^[A-Z]/.test(name);

export function deadInside() {
  const found = [];
  for (const { file, text, tree } of code) {
    const add = (node, name, what) => found.push({ file, line: lineOf(text, node.getStart()), name, what });

    // Names at the top of the file that only appear where they are made
    const uses = new Map();
    walk(tree, (n) => {
      if (ts.isIdentifier(n)) uses.set(n.text, (uses.get(n.text) ?? 0) + 1);
    });
    const once = (id, what) => {
      if (id && uses.get(id.text) === 1) add(id, id.text, what);
    };
    for (const s of tree.statements) {
      if (ts.isImportDeclaration(s) && s.importClause) {
        const { name, namedBindings: more } = s.importClause,
          what = (id) =>
            isShown(id.text) && !s.importClause.isTypeOnly
              ? "imported here, but never shown or used"
              : "imported here, but never used";
        for (const id of [
          name,
          ...(more ? (ts.isNamedImports(more) ? more.elements.map((e) => e.name) : [more.name]) : []),
        ])
          if (id) once(id, what(id));
      } else if (!s.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
        const names = ts.isVariableStatement(s)
          ? s.declarationList.declarations.map((d) => d.name).filter(ts.isIdentifier)
          : ts.isFunctionDeclaration(s) || ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s)
            ? [s.name]
            : [];
        for (const id of names)
          once(id, id && isShown(id.text) ? "made here, but never shown or used" : "made here, but never used");
      }
    }

    walk(tree, (n) => {
      // Anything after return, throw, break or continue
      if (ts.isBlock(n) || ts.isSourceFile(n) || ts.isCaseClause(n)) {
        const end = n.statements.findIndex(
          (s) =>
            ts.isReturnStatement(s) || ts.isThrowStatement(s) || ts.isBreakStatement(s) || ts.isContinueStatement(s),
        );
        const after =
          end < 0
            ? undefined
            : n.statements
                .slice(end + 1)
                .find(
                  (s) => !ts.isFunctionDeclaration(s) && !ts.isInterfaceDeclaration(s) && !ts.isTypeAliasDeclaration(s),
                );
        if (after) add(after, short(after), "never runs, because the code has already left here");
      }
      const test = ts.isIfStatement(n)
        ? n.expression
        : ts.isConditionalExpression(n)
          ? n.condition
          : ts.isWhileStatement(n)
            ? n.expression
            : ts.isBinaryExpression(n) &&
                [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken].includes(n.operatorToken.kind)
              ? n.left
              : undefined;
      if (!test) return;
      const value = valueOf(test, file);
      if (value === UNKNOWN) return;
      const and = ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken,
        or = ts.isBinaryExpression(n) && !and;
      const skipped = value
        ? ts.isIfStatement(n)
          ? n.elseStatement
          : ts.isConditionalExpression(n)
            ? n.whenFalse
            : or
              ? n.right
              : undefined
        : ts.isIfStatement(n)
          ? n.thenStatement
          : ts.isConditionalExpression(n)
            ? n.whenTrue
            : ts.isWhileStatement(n)
              ? n.statement
              : and
                ? n.right
                : undefined;
      if (skipped)
        add(skipped, short(skipped), `never runs, because "${short(test)}" is always ${value ? "true" : "false"}`);
    });
  }
  return found;
}
