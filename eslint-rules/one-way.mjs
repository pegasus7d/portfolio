/** One way for each job. Every rule here names the one place that does it. */
import { attribute, childrenOf, excused, isFunction, rule, say } from "./tree.mjs";

const isFile = (context, name) => context.filename.endsWith(`/${name}`);
/** Is this drawn once for each item of a list? */
const inList = (node) => {
  for (let n = node.parent; n; n = n.parent)
    if (
      isFunction(n) &&
      n.parent.type === "CallExpression" &&
      ["map", "flatMap"].includes(n.parent.callee.property?.name)
    )
      return true;
  return false;
};
/** picked.includes(x), also with a ! before it: several can be on at once, so it is no choice of one */
const severalCanBeOn = (n) =>
  n?.type === "UnaryExpression"
    ? severalCanBeOn(n.argument)
    : n?.type === "CallExpression" && n.callee.property?.name === "includes";

/** Libraries that move things, other than gsap */
const MOVERS =
  /^(framer-motion|motion|motion-dom|motion-v|popmotion|animejs|velocity-animate|react-motion|react-move|react-transition-group|@react-spring\/.+|react-spring|@formkit\/auto-animate|lottie-.+|@lottiefiles\/.+)(\/|$)/;

/** What only a browser has */
const BROWSER = new Set([
  "window",
  "document",
  "navigator",
  "location",
  "history",
  "localStorage",
  "sessionStorage",
  "matchMedia",
  "requestAnimationFrame",
  "IntersectionObserver",
  "ResizeObserver",
  "addEventListener",
]);

export const oneWayRules = {
  "one-choice-row": rule(
    {
      row: say(
        "This is a row of its own in which one button is chosen.",
        "There were eight of them on 1 Jan 2027, each with its own copy of the same 48 px, round corners and gold, and small differences that nobody had chosen.",
        'Use <Choices label="…" className="…" names={…} at={…} onPick={…} /> from @/components/ui/Choices. Does it have to look like something else, such as a ship or a port? Say why above it: // own look: and the reason.',
      ),
    },
    (context) => {
      if (isFile(context, "components/ui/Choices.tsx")) return {};
      return {
        JSXOpeningElement(node) {
          const role = attribute(node, "role")?.value?.value,
            pressed = attribute(node, "aria-pressed"),
            value = pressed?.value?.expression;
          const beside =
            childrenOf(node.parent.parent).filter(
              (n) => n.type === "JSXElement" && attribute(n.openingElement, "aria-pressed"),
            ).length > 1;
          const choice =
            ["tab", "radio"].includes(role) ||
            attribute(node, "aria-selected") ||
            (pressed && !severalCanBeOn(value) && (value?.type === "BinaryExpression" || beside || inList(node)));
          if (choice && !excused(context, node, "own look")) context.report({ node, messageId: "row" });
        },
      };
    },
  ),

  "one-scroller": rule(
    {
      moves: say(
        "This scrolls the page by itself ({{what}}).",
        "Seven places did this on 1 Jan 2027, each with its own words. When the page jumped, nobody knew which one had done it, and one of them forgot people who want less motion.",
        "Use scrollPageTo, scrollPageBy or scrollToPart from @/lib/scroll, and gently() for a move the visitor should see. To bring someone to a chapter, use scrollToSectionId from @/lib/journey.",
      ),
    },
    (context) => {
      if (isFile(context, "lib/scroll.ts") || !/\/(app|components|hooks|lib)\//.test(context.filename)) return {};
      const tell = (node, what) => context.report({ node, messageId: "moves", data: { what } });
      /** window, or the element that scrolls the whole page */
      const isPage = (n) =>
        n.type === "Identifier"
          ? ["window", "self", "globalThis"].includes(n.name)
          : n.type === "MemberExpression" && ["documentElement", "scrollingElement", "body"].includes(n.property.name);
      return {
        CallExpression({ callee }) {
          const name = callee.type === "Identifier" ? callee.name : callee.property?.name,
            on = callee.object && (callee.object.type === "ChainExpression" ? callee.object.expression : callee.object);
          // part.scrollTo() moves only what is inside that part, as in the resume
          if (
            /^scrollIntoView/.test(name ?? "") ||
            (["scrollTo", "scrollBy", "scroll"].includes(name) && (on ? isPage(on) : name !== "scroll"))
          )
            tell(callee, name);
        },
        AssignmentExpression({ left }) {
          if (left.type === "MemberExpression" && /^scroll(Top|Left)$/.test(left.property.name) && isPage(left.object))
            tell(left, left.property.name);
        },
      };
    },
  ),

  "one-motion-library": rule(
    {
      second: say(
        "{{name}} is a second library for movement.",
        "framer-motion added 43 KB to the first load of every page until 1 Jan 2027, for a menu and a card. The rest of the site moves with GSAP and CSS.",
        "For a simple change use a CSS transition. For something that follows the scroll use soften from @/lib/soften, and for an entrance useEntrance. Only a scene with many steps, like FilmStory.tsx, is worth the 43 KB of gsap with whenMotionAllowed from @/lib/gsap. For something that follows the visitor or turns round on its way use spring from @/lib/spring.",
      ),
    },
    (context) => {
      const look = ({ source }) => {
        const name = source?.value;
        if (typeof name === "string" && MOVERS.test(name))
          context.report({ node: source, messageId: "second", data: { name } });
      };
      return {
        ImportDeclaration: look,
        ExportNamedDeclaration: look,
        ExportAllDeclaration: look,
        ImportExpression: look,
      };
    },
  ),

  "client-needs-browser": rule(
    {
      plain: say(
        'This file says "use client", but nothing in it needs the browser.',
        "That line sends the file to every visitor, with all it imports, although the server could have done the work.",
        'Remove the line "use client", build, and look at the size of the page: a part that loads later can come along at once without it. A part that is only used inside a client part never needs it. Is it needed for another reason, such as a function that is handed to a client part? Say so above it: // needs the browser: and the reason.',
      ),
    },
    (context) => {
      const line = context.sourceCode.ast.body.find((n) => n.directive === "use client");
      // Next.js wants it in these two, whatever is in them
      if (!line || /\/app\/(.+\/)?(global-)?error\.tsx$/.test(context.filename)) return {};
      let needs = excused(context, line, "needs the browser");
      const yes = () => {
        needs = true;
      };
      return {
        // A hook, an event, a part that keeps its own state, or one that the server must leave out
        "CallExpression[callee.name=/^use[A-Z]/]": yes,
        "CallExpression[callee.property.name=/^use[A-Z]/]": yes,
        "JSXAttribute[name.name=/^on[A-Z]/]": yes,
        "ClassDeclaration[superClass]": yes,
        "Property[key.name='ssr'][value.value=false]": yes,
        Identifier(node) {
          if (
            BROWSER.has(node.name) &&
            !(node.parent.type === "MemberExpression" && node.parent.property === node && !node.parent.computed) &&
            !(node.parent.type === "Property" && node.parent.key === node)
          )
            yes();
        },
        "Program:exit"() {
          if (!needs) context.report({ node: line, messageId: "plain" });
        },
      };
    },
  ),

  "one-picture-part": rule(
    {
      plain: say(
        "This is a plain <img>.",
        "Ten of them each switched the same rule off, in eight files. A rule that is switched off that often is no rule.",
        'Use <SmallPicture src="/…" alt="" width={…} height={…} /> from @/components/ui/SmallPicture. For a large photo use next/image, which makes it smaller for a phone.',
      ),
    },
    (context) => ({
      JSXOpeningElement(node) {
        if (node.name.name === "img" && !isFile(context, "components/ui/SmallPicture.tsx"))
          context.report({ node, messageId: "plain" });
      },
    }),
  ),
};
