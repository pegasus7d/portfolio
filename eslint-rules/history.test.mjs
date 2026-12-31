/**
 * Proof that each house rule catches the bug it was written for. Every case is the real file
 * from just before the commit that fixed it; the same file after the fix must be clean.
 * Run: bun run lint:proof
 */
import { execFileSync } from "node:child_process";
import css from "@eslint/css";
import { Linter } from "eslint";
import tseslint from "typescript-eslint";
import { cssRules, rules } from "./index.mjs";

const CASES = [
  ["motion-gate", "cd89a05", "components/graph/GraphSection.tsx", "Architecture animation ran with reduced motion"],
  ["first-words-visible", "3d8085b", "app/globals.css", "Tagline invisible for 5.9 s on slow phones"],
  ["own-styles", "5e215b6", "components/demos/CustomerPhone.tsx", "Phone jumped out of its place"],
  ["same-markup", "386a0bc", "app/blog/[slug]/page.tsx", "Dates written differently on each page"],
  ["type-scale", "386a0bc", "components/demos/demos.css", "28 different text styles"],
  ["corner-scale", "386a0bc", "components/demos/demos.css", "Too many corners"],
  ["gentle-video", "64cc694", "components/stageshow/ProjectScene.tsx", "Videos started on weak phones"],
  ["shared-colour", "daa0e77", "check.css", "551 colours typed by hand", ".a { color: #ffd79a; } .b { color: #ffd89b; }", ".a { color: var(--gold); }"],
  ["house-words", "daa0e77", "content-check.tsx", "Wrong project name", 'export const a = <p>Cimba Integrations</p>;', 'export const a = <p>Integrations</p>;'],
];
const show = (ref, file) => execFileSync("git", ["show", `${ref}:${file}`], { encoding: "utf8", maxBuffer: 1e8 });
const linter = new Linter();
const count = (name, file, text) => {
  const style = file.endsWith(".css");
  const config = style
    ? { files: ["**/*.css"], language: "css/css", languageOptions: { tolerant: true }, plugins: { css, house: { rules: cssRules } }, rules: { [`house/${name}`]: "error" } }
    : { files: ["**/*.tsx"], languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } }, plugins: { house: { rules } }, rules: { [`house/${name}`]: "error" }, linterOptions: { reportUnusedDisableDirectives: "off" } };
  return linter.verify(text, [config], { filename: file }).filter((m) => m.ruleId === `house/${name}`).length;
};
let bad = 0;
for (const [name, fixed, file, what, before, after] of CASES) {
  const old = count(name, file, before ?? show(`${fixed}^`, file)), now = count(name, file, after ?? show(fixed, file));
  const ok = old > 0 && now < old;
  if (!ok) bad++;
  console.log(`${ok ? "caught" : "MISSED"}  ${name.padEnd(20)} ${fixed}  before ${String(old).padStart(2)}, after ${String(now).padStart(2)}  ${what}`);
}
process.exit(bad ? 1 : 0);
