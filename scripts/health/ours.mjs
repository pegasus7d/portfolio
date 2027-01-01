/** Which files are ours, and on which of their lines something happens. */
import { globSync, readFileSync } from "node:fs";
import ts from "typescript";

/** Not counted, and why. Packages and made files are never in these folders. */
export const LEFT_OUT = [
  ["components/stageshow/kit/", "copied from the Stageshow kit"],
  ["components/DevAnnotations.tsx", "only for us, never in the real site"],
  ["lib/fonts.ts", "Next.js turns it into styles while building, so nothing in it runs"],
];
export const ourFiles = () =>
  globSync("{app,components,hooks,lib}/**/*.{ts,tsx}")
    .filter((f) => !f.endsWith(".d.ts") && !LEFT_OUT.some(([where]) => f.startsWith(where)))
    .sort();

const NOTHING_RUNS = new Set([
  ts.SyntaxKind.ImportDeclaration,
  ts.SyntaxKind.ExportDeclaration,
  ts.SyntaxKind.InterfaceDeclaration,
  ts.SyntaxKind.TypeAliasDeclaration,
  ts.SyntaxKind.FunctionDeclaration,
  ts.SyntaxKind.ClassDeclaration,
  ts.SyntaxKind.Block,
  ts.SyntaxKind.EmptyStatement,
]);
const isStep = (n) =>
  (ts.isStatement(n) &&
    !NOTHING_RUNS.has(n.kind) &&
    !(ts.isExpressionStatement(n) && ts.isStringLiteral(n.expression))) ||
  (n.parent && ts.isArrowFunction(n.parent) && n.parent.body === n && !ts.isBlock(n));

/** Tells if a place in a file lies inside a function */
export function insideFunctions() {
  const known = new Map();
  return ({ file, line, column }) => {
    if (!known.has(file)) {
      const tree = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true),
        bodies = [],
        look = (n) => {
          if (ts.isFunctionLike(n) && n.body) bodies.push([n.body.getStart(), n.body.end]);
          else ts.forEachChild(n, look);
        };
      look(tree);
      known.set(file, { starts: tree.getLineStarts(), bodies });
    }
    const { starts, bodies } = known.get(file),
      at = starts[line] + column;
    return bodies.some(([from, to]) => from <= at && at < to);
  };
}

/** Every step of a file: a statement, or the short body of an arrow function. Smaller ones come after the one they are in. */
export function stepsOf(file) {
  const tree = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true),
    steps = [];
  const look = (n) => {
    if (isStep(n))
      steps.push({ from: n.getStart(), to: n.end, line: tree.getLineAndCharacterOfPosition(n.getStart()).line + 1 });
    ts.forEachChild(n, look);
  };
  look(tree);
  return { steps, lineStarts: tree.getLineStarts(), lines: tree.getLineStarts().length };
}
