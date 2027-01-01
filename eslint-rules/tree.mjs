/** Small tools for every rule file: how a message is built, and how to look through the code. */

/** What is wrong, why it matters and how to repair it, in the same form everywhere */
export const say = (what, why, fix) => `${what}\n    Why: ${why}\n    Fix: ${fix}`;
export const rule = (messages, create, extra = {}) => ({
  meta: { type: "problem", schema: [], messages, ...extra },
  create,
});
export const isFunction = (n) => Boolean(n) && /Function/.test(n.type);
export const childrenOf = (n) =>
  Object.keys(n).flatMap((k) => (k === "parent" ? [] : [n[k]].flat().filter((c) => c && typeof c.type === "string")));

/** An attribute of a JSX element */
export const attribute = (el, name) => el.attributes.find((a) => a.type === "JSXAttribute" && a.name.name === name);

/** Is there a comment with this word and a reason of three words or more, on this line or the one above? */
export const excused = (context, node, word) => {
  const line = node.loc.start.line;
  return context.sourceCode
    .getAllComments()
    .some(
      (c) =>
        (c.loc.end.line === line || c.loc.end.line === line - 1) &&
        new RegExp(`${word}:\\s*\\S+(\\s+\\S+){2,}`).test(c.value),
    );
};
