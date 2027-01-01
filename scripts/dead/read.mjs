/** Reads our files once, and finds every piece of text, name and part of a condition in the code. */
import { globSync, readFileSync } from "node:fs";
import ts from "typescript";

const files = (pattern) => globSync(pattern).map((file) => ({ file, text: readFileSync(file, "utf8") }));

export const code = files("{app,components,hooks,lib}/**/*.{ts,tsx}")
  .concat(files("*.ts").filter((f) => f.file !== "next-env.d.ts"))
  .map((f) => ({ ...f, tree: ts.createSourceFile(f.file, f.text, ts.ScriptTarget.Latest, true) }));
// Comments are blanked, not cut, so line numbers stay right
export const styles = files("{app,components}/**/*.css").map(({ file, text }) => ({
  file,
  text: text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " ")),
}));
export const content = files("content/**/*.md");

export const lineOf = (text, at) => text.slice(0, at).split("\n").length;
export function walk(node, visit) {
  visit(node);
  ts.forEachChild(node, (child) => walk(child, visit));
}

/** A sentence for the reader. "Nobody decided" does not use a class called .nobody */
const isSentence = (text) => /[a-z][.,!?:](\s|$)|^\s*[A-Z][\w']* \w/.test(text);
/** `words`: every word inside a piece of text that is not a sentence. `starts`: the first half of a name put together in code, like `side-${where}`. */
export const words = new Set(),
  starts = new Set();
for (const { tree } of code)
  walk(tree, (node) => {
    if (!ts.isStringLiteralLike(node) && !ts.isTemplateHead(node) && !ts.isTemplateMiddleOrTemplateTail(node)) return;
    if (isSentence(node.text)) return;
    const found = node.text.split(/[\s"'`,()[\]{}=<>#/]+/).filter(Boolean);
    for (const word of found) {
      words.add(word);
      for (const part of word.split(".")) words.add(part);
    }
    const goesOn =
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      (ts.isBinaryExpression(node.parent) && node.parent.left === node);
    if (goesOn && /\w-$/.test(node.text)) starts.add(found.at(-1));
  });
