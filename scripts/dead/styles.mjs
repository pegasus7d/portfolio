/** Classes, variables and animations in style files that nothing uses. */
import ts from "typescript";
import { code, lineOf, starts, styles, walk, words } from "./read.mjs";

const everything = [...code, ...styles].map((f) => f.text).join("\n");
const readSomewhere = new Set(
  [...everything.matchAll(/(?:var|getPropertyValue)\(\s*["'`]?(--[\w-]+)/g)].map((m) => m[1]),
);
const animated = new Set(
  [...everything.matchAll(/animation(?:-name|Name)?\s*:([^;}]*)/g)].flatMap((m) => m[1].split(/[\s,"'`]+/)),
);
const usedClass = (name) => words.has(name) || [...starts].some((s) => name.startsWith(s));

export function unusedStyles() {
  const found = [];
  for (const { file, text } of styles) {
    const add = (at, name, what) => {
      if (!found.some((f) => f.file === file && f.name === name))
        found.push({ file, line: lineOf(text, at), name, what });
    };
    for (const rule of text.matchAll(/([^{};]+)\{/g))
      if (!/^\s*@/.test(rule[1]))
        for (const c of rule[1].matchAll(/\.([a-zA-Z][\w-]*)/g))
          if (!usedClass(c[1])) add(rule.index + c.index, c[0], "class");
    for (const v of text.matchAll(/(?<![\w-])(--[\w-]+)\s*:/g))
      if (!readSomewhere.has(v[1])) add(v.index, v[1], "variable");
    for (const k of text.matchAll(/@keyframes\s+([\w-]+)/g)) if (!animated.has(k[1])) add(k.index, k[1], "animation");
  }
  // Variables that the code sets, as in style={{ "--at": 2 }}, and no style reads
  for (const { file, text, tree } of code)
    walk(tree, (node) => {
      if (
        file.includes("/") &&
        ts.isStringLiteral(node) &&
        /^--[\w-]*\w$/.test(node.text) &&
        !readSomewhere.has(node.text)
      )
        found.push({
          file,
          line: lineOf(text, node.getStart()),
          name: node.text,
          what: "variable, set here and read by no style",
        });
    });
  return found;
}
