/** Each thing in the code is done in one way, and these rules keep it so. */
import { attribute, excused, rule, say } from "./tree.mjs";

const isFile = (context, name) => context.filename.endsWith(`/${name}`);

export const evenRules = {
  "busy-button": rule(
    {
      off: say(
        "This button is switched off with {{how}}.",
        "The browser takes the keyboard away from a disabled button, so someone without a mouse has to start at the top again. Four demos did that until 1 Jan 2027.",
        "Use <BusyButton busy={…}> from @/components/ui/BusyButton: a press does nothing, and the keyboard stays. Can nobody stand on the button when it goes off? Then disabled may stay, with the reason on the line above it: // off for now: and the reason.",
      ),
    },
    (context) => {
      if (isFile(context, "components/ui/BusyButton.tsx")) return {};
      return {
        JSXOpeningElement(node) {
          if (node.name.name !== "button") return;
          const disabled = attribute(node, "disabled"),
            byHand = attribute(node, "aria-disabled");
          if (disabled && !excused(context, disabled, "off for now"))
            context.report({ node: disabled, messageId: "off", data: { how: "disabled" } });
          if (byHand) context.report({ node: byHand, messageId: "off", data: { how: "aria-disabled by hand" } });
        },
      };
    },
  ),

  "one-fold": rule(
    {
      own: say(
        "This is a <details> of its own.",
        "There were seven on 1 Jan 2027 with four different looks, and two of those looks were the same one written twice.",
        'Use <Fold look="gold" title="…"> from @/components/ui/Fold, or look="words" for a longer version of what stands above it. Does a box around it give it a look? Then look="own", with a class in the style file of that box.',
      ),
    },
    (context) => ({
      JSXOpeningElement(node) {
        if (node.name.name === "details" && !isFile(context, "components/ui/Fold.tsx"))
          context.report({ node, messageId: "own" });
      },
    }),
  ),
};
