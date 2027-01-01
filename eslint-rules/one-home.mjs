/** One home for each value that is used more than once. The rules read the values from that home, so they never go out of date. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./imports.mjs";
import { rule, say } from "./tree.mjs";

const read = (file) => readFileSync(path.join(ROOT, file), "utf8");
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
/** Every piece of text in the code, also between two tags */
const texts = (look) => ({
  JSXText: (n) => look(n, n.value),
  Literal: (n) => typeof n.value === "string" && look(n, n.value),
  TemplateElement: (n) => look(n, n.value.raw),
});

/** EMAIL, LINKEDIN and GITHUB, each with what finds it. A project on GitHub has its own address, which goes on after mine. */
const ADDRESSES = [...read("lib/address.ts").matchAll(/\b([A-Z]+) = "([^"]+)"/g)].map(([, name, url]) => [
  name,
  new RegExp(`${escaped(url.replace(/^https:\/\/(www\.)?/, ""))}(?![\\w-]|/\\w)`, "i"),
]);

export const oneHomeRules = {
  "one-address": rule(
    {
      typed: say(
        "My address ({{name}}) is typed by hand here.",
        "Email, LinkedIn and GitHub stood in four files until 1 Jan 2027. After a change, one forgotten place sends people to the old address.",
        "Use {{name}} from @/lib/address, and plainAddress({{name}}) for the words people read.",
      ),
    },
    (context) =>
      context.filename.endsWith("/lib/address.ts")
        ? {}
        : texts((node, text) => {
            for (const [name, found] of ADDRESSES)
              if (found.test(text)) context.report({ node, messageId: "typed", data: { name } });
          }),
  ),
};
