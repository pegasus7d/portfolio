import { Glob } from "bun";
import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import resume from "@/components/resume/resume.json";
import { factsIn } from "@/eslint-rules/one-home.mjs";
import { OUT } from "@/hooks/useTurn";
import { EMAIL, GITHUB, LINKEDIN, plainAddress } from "@/lib/address";
import { FACTS } from "@/lib/facts";
import { CALM, wantsCalm } from "@/lib/motion";
import { nightBlue, quietColour, wordsColour } from "@/lib/site";

/** Values that also stand in a file which cannot read them from their home: the resume and the texts */

test("the page and the resume give the same email, LinkedIn and GitHub", () => {
  const inResume = resume.links.map((l) => l.href);
  for (const mine of [`mailto:${EMAIL}`, LINKEDIN, GITHUB])
    expect(
      inResume,
      `The resume does not have ${mine}. Correct lib/address.ts, or the PDF and then bun run resume`,
    ).toContain(mine);
});
test("every project on GitHub is in my own account", () => {
  const repos = readdirSync("content/projects").flatMap(
    (f) => /^repo: "(.+)"$/m.exec(readFileSync(`content/projects/${f}`, "utf8"))?.[1] ?? [],
  );
  expect(repos.length).toBeGreaterThan(0);
  for (const repo of repos) expect(repo).toStartWith(`${GITHUB}/`);
});
test("an address is shown without https:// and www.", () => {
  expect(plainAddress("https://www.example.com/me")).toBe("example.com/me");
  expect(plainAddress("https://example.com")).toBe("example.com");
});
test("the resume tells the same facts as the page, and every fact is found in the resume or in content/", () => {
  const texts = ["projects", "blog"].flatMap((kind) =>
    readdirSync(`content/${kind}`).map((f) => readFileSync(`content/${kind}/${f}`, "utf8")),
  );
  const inResume = factsIn(JSON.stringify(resume).replaceAll("**", ""));
  for (const { all, said, real } of inResume) expect(said, `The resume says "${all}". Compare lib/facts.ts`).toBe(real);
  const found = new Set([...inResume, ...factsIn(texts.join("\n"))].map((f) => f.name));
  // A fact that nobody finds any more is compared with nothing: teach TOLD in eslint-rules/one-home.mjs the new words
  expect([...found].sort()).toEqual(Object.keys(FACTS).sort());
});
test("the browser learns the order of the layers before it reads any style", () => {
  expect(readFileSync("app/layout.tsx", "utf8")).toStartWith('import "./layers.css";\n');
  expect(readFileSync("app/layers.css", "utf8")).toEndWith("@layer base, stageshow, parts;\n");
});
test("nothing in the bundled kit stands outside a layer, or it would win over every style of ours", () => {
  for (const file of new Glob("components/stageshow/kit/**/*.css").scanSync()) {
    const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect({ file, outside: css.match(/^(?!@layer )[^\s}].*/gm) }).toEqual({ file, outside: null });
  }
});
test("new content waits in the code exactly as long as the styles need to fade out the old", () => {
  expect(readFileSync("app/names.css", "utf8")).toContain(`--time-out: ${OUT}ms;`);
});
test("the browser bar and the shared picture have the colours of the page", () => {
  const css = readFileSync("app/names.css", "utf8");
  for (const [name, value] of Object.entries({ bg: nightBlue, "text-primary": wordsColour, "text-muted": quietColour }))
    expect(css).toContain(`--${name}: ${value};`);
});
test("the page asks for less motion in the same words before and after its code has arrived", () => {
  expect(wantsCalm.toString()).toContain(CALM);
});
