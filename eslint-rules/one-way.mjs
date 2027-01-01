/** One way for each job. Every rule here names the one place that does it. */
import { attribute, childrenOf, excused, isFunction, rule, say } from "./tree.mjs";

const isFile = (context, name) => context.filename.endsWith(`/${name}`);
/** Is this drawn once for each item of a list? */
const inList = (node) => { for (let n = node.parent; n; n = n.parent) if (isFunction(n) && n.parent.type === "CallExpression" && ["map", "flatMap"].includes(n.parent.callee.property?.name)) return true; return false; };
/** picked.includes(x), also with a ! before it: several can be on at once, so it is no choice of one */
const severalCanBeOn = (n) => (n?.type === "UnaryExpression" ? severalCanBeOn(n.argument) : n?.type === "CallExpression" && n.callee.property?.name === "includes");

export const oneWayRules = {
  "one-choice-row": rule({
    row: say("This is a row of its own in which one button is chosen.", "There were eight of them on 1 Jan 2027, each with its own copy of the same 48 px, round corners and gold, and small differences that nobody had chosen.", "Use <Choices label=\"…\" className=\"…\" names={…} at={…} onPick={…} /> from @/components/ui/Choices. Does it have to look like something else, such as a ship or a port? Say why above it: // own look: and the reason."),
  }, (context) => {
    if (isFile(context, "components/ui/Choices.tsx")) return {};
    return {
      JSXOpeningElement(node) {
        const role = attribute(node, "role")?.value?.value, pressed = attribute(node, "aria-pressed"), value = pressed?.value?.expression;
        const beside = childrenOf(node.parent.parent).filter((n) => n.type === "JSXElement" && attribute(n.openingElement, "aria-pressed")).length > 1;
        const choice = ["tab", "radio"].includes(role) || attribute(node, "aria-selected") || (pressed && !severalCanBeOn(value) && (value?.type === "BinaryExpression" || beside || inList(node)));
        if (choice && !excused(context, node, "own look")) context.report({ node, messageId: "row" });
      },
    };
  }),
};
