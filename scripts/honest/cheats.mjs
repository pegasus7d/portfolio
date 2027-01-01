/** Finds what switches a check off in the code itself. It reads every file as text, so no setting of another tool can hide one from it. */
import ts from "typescript";

const ASK = "If it truly cannot be repaired, show the owner this line and wait for their yes.";
/** What was found: the words for the reader. `agreed` ones may stand in the owner's list, the others never may. */
const KINDS = {
  types: {
    what: "This comment switches TypeScript off.",
    why: "@ts-nocheck in four files of the kit once hid 68 mistakes, and every new one after them.",
    fix: "Repair the type. lib/list.ts and lib/contract.ts help with most.",
  },
  counted: {
    what: "This comment hides code from the coverage.",
    why: "The number then says that everything is tested, and it is not.",
    fix: "Write a test for these lines, or delete them if they can never run.",
  },
  claim: {
    what: "This claims a type without any proof.",
    why: "TypeScript believes it, and the mistake shows only for a visitor.",
    fix: "Check the value once where it comes in, with isGroup() or agreed() from lib/contract.ts. What the browser really has goes into lib/dom.d.ts.",
    agreed: true,
  },
  rule: {
    what: "This comment switches a rule off.",
    why: "The rule was written for a mistake that really happened here.",
    fix: "Write it the way the rule asks. If the rule gives wrong advice, repair the rule.",
    agreed: true,
  },
  form: {
    what: "This comment keeps code away from the formatter.",
    why: "One form for all files only helps when no piece is left out.",
    fix: "Take the comment away and run `bun run format`.",
  },
  left: {
    what: "This test does not run, or lets the others not run.",
    why: "Everything looks green, and nobody is watching this part any more.",
    fix: "Repair the test, or delete it and say what is unguarded now.",
  },
  again: {
    what: "A failed test gets a second try.",
    why: "A test that passes the second time hides a real problem.",
    fix: "Find out why it fails now and then, and wait for the thing itself.",
  },
  soft: {
    what: "This check lets the test go on after it failed, and does not say why.",
    why: "What comes after it then says nothing.",
    fix: "Use expect(). If several results are wanted from one look, say so above it: // on purpose: and the reason.",
  },
  silent: {
    what: "This hides an error without a word.",
    why: "The part stays broken, and neither the log nor the next reader hears of it.",
    fix: "Call report(error) from lib/report.ts, or show something else in its place. If nothing is lost, say in the block why.",
  },
};

const pathOf = (n) =>
  ts.isIdentifier(n)
    ? [n.text]
    : ts.isPropertyAccessExpression(n)
      ? [...pathOf(n.expression), n.name.text]
      : ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression)
        ? [...pathOf(n.expression), n.argumentExpression.text]
        : ts.isCallExpression(n)
          ? pathOf(n.expression)
          : [""];
const words = (comment) => comment.replace(/^\/[/*]+|\*\/$/g, "").trim();
const isReason = (comment) =>
  words(comment)
    .split(/\s+/)
    .filter((w) => /[a-z]{2}/i.test(w)).length >= 2;

/** Every comment of a file, with its place */
function commentsOf(tree, text) {
  const found = new Map(),
    shown = [],
    keep = (list) => {
      for (const c of list ?? []) found.set(c.pos, { at: c.pos, end: c.end, text: text.slice(c.pos, c.end) });
    };
  const look = (n) => {
    // What a visitor reads is no comment, also when it looks like one
    if (n.kind === ts.SyntaxKind.JsxText) {
      shown.push(n);
      return;
    }
    const parts = n
      .getChildren(tree)
      .filter((c) => c.kind < ts.SyntaxKind.FirstJSDocNode || c.kind > ts.SyntaxKind.LastJSDocNode);
    if (parts.length) {
      parts.forEach(look);
      return;
    }
    keep(ts.getLeadingCommentRanges(text, n.pos));
    keep(ts.getTrailingCommentRanges(text, n.end));
  };
  look(tree);
  return [...found.values()].filter((c) => !shown.some((n) => n.pos <= c.at && c.at < n.end));
}

/** Nothing happens in here, and nothing is given back: { }, { return; }, or => undefined */
const NOTHING = new Set(["undefined", "void 0", "({})"]);
const doesNothing = (body) =>
  ts.isBlock(body)
    ? body.statements.every((s) => ts.isReturnStatement(s) && (!s.expression || NOTHING.has(s.expression.getText())))
    : NOTHING.has(body.getText());

/**
 * Every way in one file to switch a check off
 * @param {string} file
 * @param {string} text
 * @returns {{ file: string, line: number, kind: keyof typeof KINDS, name: string }[]}
 */
export function cheatsIn(file, text) {
  const found = [],
    isTest = /^tests\/|\.(test|e2e)\./.test(file);
  if (!/\.(ts|tsx|mts|js|jsx|mjs|cjs)$/.test(file)) {
    for (const m of text.matchAll(/\/\*\s*eslint-disable[\w-]*\s*([^*]*)/g))
      found.push({
        file,
        line: text.slice(0, m.index).split("\n").length,
        kind: "rule",
        name: m[1].split("--")[0].trim(),
      });
    for (const m of text.matchAll(/\/\*\s*prettier-ignore/g))
      found.push({ file, line: text.slice(0, m.index).split("\n").length, kind: "form", name: "" });
    return found;
  }
  const tree = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    /\.(tsx|jsx|mjs|js)$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const lineOf = (at) => tree.getLineAndCharacterOfPosition(at).line + 1,
    comments = commentsOf(tree, text);
  const add = (at, kind, name = "") => found.push({ file, line: lineOf(at), kind, name });
  /** Is there a reason inside this piece of code, or on the line above it? */
  const explained = (n, mark = "") =>
    comments.some(
      (c) =>
        ((c.at >= n.getStart() && c.end <= n.end) || lineOf(c.end) === lineOf(n.getStart()) - 1) &&
        c.text.includes(mark) &&
        isReason(c.text.replace(mark, "")),
    );

  for (const { at, text: comment } of comments) {
    if (/(^|\n)[\s/*]*@ts-(nocheck|ignore|expect-error)\b/.test(comment)) add(at, "types");
    if (/\b(c8|v8|istanbul|playwright|node:coverage|bun|coverage)[\s:-]+(ignore|disable)\b/i.test(comment))
      add(at, "counted");
    if (/^\/[/*]+\s*prettier-ignore/.test(comment)) add(at, "form");
    const off = comment.match(/^\/[/*]\s*eslint-disable[\w-]*\s*([^*\n]*)/);
    if (off) add(at, "rule", off[1].split("--")[0].trim());
  }
  const look = (n) => {
    if (ts.isAsExpression(n) || ts.isTypeAssertionExpression(n)) {
      const inner = ts.isParenthesizedExpression(n.expression) ? n.expression.expression : n.expression;
      if (n.type.kind === ts.SyntaxKind.AnyKeyword) add(n.getStart(), "claim", "as any");
      else if (
        ts.isAsExpression(inner) &&
        [ts.SyntaxKind.UnknownKeyword, ts.SyntaxKind.NeverKeyword].includes(inner.type.kind)
      )
        add(n.getStart(), "claim", `as ${inner.type.getText()} as`);
    }
    if (ts.isCatchClause(n) && doesNothing(n.block) && !explained(n.block)) add(n.getStart(), "silent");
    if (ts.isCallExpression(n)) {
      const path = pathOf(n.expression),
        last = path.at(-1),
        given = n.arguments.at(-1);
      if (
        last === "catch" &&
        given &&
        (ts.isArrowFunction(given) || ts.isFunctionExpression(given)) &&
        doesNothing(given.body) &&
        !explained(n)
      )
        add(given.getStart(), "silent");
      if (isTest && ["test", "it", "describe"].includes(path[0])) {
        const why = n.arguments[1],
          reason =
            why && ts.isStringLiteralLike(why) ? /\S+\s+\S+\s+\S+/.test(why.text) : why && ts.isTemplateExpression(why);
        if (path.some((w) => ["only", "fixme", "fail", "failing", "todo", "skipIf", "todoIf"].includes(w)))
          add(n.getStart(), "left");
        // A machine without a graphics chip may skip a test, when it says so
        else if (path.includes("skip") && (!reason || n.arguments[0].kind === ts.SyntaxKind.TrueKeyword))
          add(n.getStart(), "left");
      }
      if (isTest && /^x(it|test|describe)$/.test(path[0])) add(n.getStart(), "left");
      if (
        isTest &&
        path[0] === "expect" &&
        path.includes("soft") &&
        ts.isPropertyAccessExpression(n.expression) &&
        last === "soft"
      ) {
        let s = n;
        while (!ts.isStatement(s)) s = s.parent;
        if (!explained(s, "on purpose:")) add(n.getStart(), "soft");
      }
    }
    if (
      ts.isPropertyAssignment(n) &&
      ["retries", "retry"].includes(n.name.getText()) &&
      n.initializer.getText() !== "0"
    )
      add(n.getStart(), "again");
    if (
      ts.isStringLiteralLike(n) &&
      file === "scripts/ci.mjs" &&
      /--(retries|retry|rerun|pass-with-no-tests)\b/.test(n.text)
    )
      add(n.getStart(), "again");
    ts.forEachChild(n, look);
  };
  look(tree);
  return found;
}

/**
 * For the reader, in the form of all our messages
 * @param {ReturnType<typeof cheatsIn>[number]} found
 */
export const sayCheat = ({ file, line, kind, name }) =>
  `${file}:${line}  ${KINDS[kind].what}${name ? ` (${name})` : ""}\n    Why: ${KINDS[kind].why}\n    Fix: ${KINDS[kind].fix} ${ASK}`;
/** May the owner agree to one of these? */
export const mayBeAgreed = ({ kind }) => Boolean(KINDS[kind].agreed);
