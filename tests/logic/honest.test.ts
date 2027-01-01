import { expect, test } from "bun:test";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cheatsIn, sayCheat } from "@/scripts/honest/cheats.mjs";
import { compare, stricter, withoutYes } from "@/scripts/honest/compare.mjs";

/** Each way to switch a check off, next to honest code that looks a little like it. Without this, honest itself could be blind. */
const CHEATS = [
  {
    way: "a file that TypeScript skips",
    file: "components/stageshow/kit/act.ts",
    wrong: "// @ts-nocheck -- vendored\nexport const a = 1;",
    right: "// It once had @ts-nocheck at the top\nexport const a = 1;",
  },
  {
    way: "a line that TypeScript skips",
    file: "lib/a.ts",
    wrong: "// @ts-ignore\nexport const a = 1;\n/* @ts-expect-error -- later */\nexport const b = 1;",
    right: 'export const a = "// @ts-ignore";',
  },
  {
    way: "a line in JSX that TypeScript skips",
    file: "app/a.tsx",
    wrong: "export const a = <p>{/* @ts-expect-error */}<b /></p>;",
    right: "export const a = <p>// @ts-ignore is only a text here</p>;",
  },
  {
    way: "a type claimed in two steps",
    file: "lib/a.ts",
    wrong: "export const a = (1 as unknown) as string, b = 1 as any, c = <any>1;",
    right: "export const a = [1, 2] as const; let b: unknown = 1;",
  },
  {
    way: "lines hidden from the coverage",
    file: "lib/a.ts",
    wrong:
      "/* v8 ignore next 3 */\n/* istanbul ignore else */\n// c8 ignore start\n/* playwright ignore */\n/* node:coverage disable */\nexport const a = 1;",
    right: "// v8 is the engine of Chrome\nexport const a = 1;",
  },
  {
    way: "a rule switched off in code",
    file: "lib/a.ts",
    wrong: "// eslint-disable-next-line eqeqeq -- it compares with null\nexport const a = 1;",
    right: "// eslint reads this file\nexport const a = 1;",
  },
  {
    way: "a rule switched off in styles",
    file: "app/a.css",
    wrong: "/* eslint-disable-next-line house/type-scale -- a logo */ .a { color: red; }",
    right: "/* a logo */ .a { color: red; }",
  },
  {
    way: "code kept away from the formatter",
    file: "app/a.tsx",
    wrong: "// prettier-ignore\nconst a = <p>{/* prettier-ignore */}<b /></p>;",
    right: "// prettier writes this file\nconst a = 1;",
  },
  {
    way: "styles kept away from the formatter",
    file: "app/a.css",
    wrong: "/* prettier-ignore */ .a { color: red; }",
    right: "/* a logo */ .a { color: red; }",
  },
  {
    way: "tests that do not run",
    file: "tests/e2e/a.e2e.ts",
    wrong:
      'test.only("a", f); test.fixme("a", f); test.fail(); test.skip(true, "it is slow on this computer"); test.skip(slow); test.describe.skip("a", f); test["only"]("a", f); xit("a", f);',
    right: 'test.skip(!chip, "This machine has no graphics chip"); test("a", f); list.only();',
  },
  {
    way: "a second try",
    file: "playwright.config.ts",
    wrong: "export default { retries: 2 };",
    right: "export default { retries: 0 };",
  },
  {
    way: "a second try for one group",
    file: "tests/e2e/a.e2e.ts",
    wrong: "test.describe.configure({ retries: 1 });",
    right: 'test.describe.configure({ mode: "serial" });',
  },
  {
    way: "a check that lets the test go on",
    file: "tests/e2e/a.e2e.ts",
    wrong: "expect.soft(a).toBe(1);",
    right: "// on purpose: all sizes are wanted from one look\nexpect.soft(a).toBe(1);",
  },
  {
    way: "an error that is hidden",
    file: "lib/a.ts",
    wrong:
      "try { f(); } catch {}\ntry { f(); } catch (e) { return; }\ng().catch(() => {});\ng().catch(() => undefined);\ng().catch(function () { });",
    right:
      "try { f(); } catch { /* private window: nothing to remember */ }\ntry { f(); } catch (e) { report(e); }\n// Some browsers do not start a film by themselves\ng().catch(() => {});\ng().catch(report);",
  },
];
const WANTED: Record<string, number> = {
  "a line that TypeScript skips": 2,
  "a type claimed in two steps": 3,
  "lines hidden from the coverage": 5,
  "code kept away from the formatter": 2,
  "tests that do not run": 8,
  "an error that is hidden": 5,
};

for (const { way, file, wrong, right } of CHEATS) {
  test(`${way} is found, and honest code is left alone`, () => {
    expect(cheatsIn(file, wrong)).toHaveLength(WANTED[way] ?? 1);
    expect(cheatsIn(file, right)).toEqual([]);
  });
}

test("the message names the place and what to do, but no way around the check", () => {
  const said = cheatsIn("lib/a.ts", "\n// @ts-ignore\nconst a = 1;")
    .map((c) => sayCheat(c))
    .join("");
  expect(said).toStartWith("lib/a.ts:2 ");
  expect(said).toContain("Fix: Repair the type.");
  expect(said).not.toContain("agreed.json");
});

const now = {
  exceptions: ["old one"],
  sorts: {
    styles: [
      { file: "a.css", on: { size: "[8]", colour: "" } },
      { file: "b.css", on: { size: "[8]", colour: "" } },
    ],
  },
  strict: { strict: true },
  gates: { check: "types && rules" },
  mayNotFall: { coverage: 92 },
  mayNotRise: { page: 400 },
};
const agreed = {
  about: "",
  exceptions: ["old one"],
  rules: { styles: { size: "[8]", colour: "" } },
  strict: { strict: true },
  gates: { check: ["types", "rules"] },
  mayNotFall: { coverage: 92 },
  mayNotRise: { page: 400 },
};
const WEAKER = [
  { way: "one more exception", change: { exceptions: ["old one", "new one"] }, says: "New exception: new one" },
  {
    way: "a rule that is off for one file",
    change: { sorts: { styles: [now.sorts.styles[0], { file: "b.css", on: { size: "[8]" } }] } },
    says: "Rule switched off: colour, for b.css",
  },
  {
    way: "a rule with looser settings",
    change: { sorts: { styles: [{ file: "a.css", on: { size: "[99]", colour: "" } }] } },
    says: "Rule with other settings: size, for styles",
  },
  { way: "no file left for the rules", change: { sorts: {} }, says: "No rule looks at styles any more" },
  {
    way: "a setting of TypeScript that is off",
    change: { strict: { strict: false } },
    says: "TypeScript is less strict: strict is off in tsconfig.json",
  },
  {
    way: "a check that nobody starts",
    change: { gates: { check: "types" } },
    says: 'A check no longer runs: "rules" is gone from check',
  },
  {
    way: "a lower coverage limit",
    change: { mayNotFall: { coverage: 80 } },
    says: "A limit got weaker: coverage, from 92 to 80",
  },
  {
    way: "a coverage limit that is gone",
    change: { mayNotFall: {} },
    says: "A limit got weaker: coverage, from 92 to undefined",
  },
  { way: "a heavier page", change: { mayNotRise: { page: 500 } }, says: "A limit got weaker: page, from 400 to 500" },
];
for (const { way, change, says } of WEAKER) {
  test(`${way} is weaker than agreed`, () => {
    expect(compare({ ...now, ...change }, agreed).weaker.map(({ what }) => what)).toEqual([says]);
    expect(stricter({ ...now, ...change }, agreed)).toBeNull();
  });
}

test("only the owner's yes to exactly this line lets something looser out", () => {
  const news = ["New exception: a.ts", "A limit got weaker: coverage, from 92 to 80"];
  expect(withoutYes(news, "A repair\n\nThe owner has agreed.")).toEqual(news);
  expect(withoutYes(news, "A repair\n\nAgreed-by-owner: yes, all of it")).toEqual(news);
  expect(withoutYes(news, "A repair\n\nAgreed-by-owner: New exception: a.ts")).toEqual([news[1] ?? ""]);
});

test("the agreement can only become stricter", () => {
  expect(compare(now, agreed)).toEqual({ weaker: [], spare: [] });
  expect(
    stricter({ ...now, exceptions: [], mayNotFall: { coverage: 95 }, mayNotRise: { page: 380 } }, agreed),
  ).toMatchObject({ exceptions: [], mayNotFall: { coverage: 95 }, mayNotRise: { page: 380 } });
});

test("honest is part of the checks that stop a push", () => {
  expect(readFileSync("package.json", "utf8")).toMatch(/"check": ".*bun run honest/);
  expect(readFileSync("scripts/ci.mjs", "utf8")).toContain('"run check"');
});

test("a copy without origin/main, as on Vercel, can be built but not pushed", () => {
  const box = mkdtempSync(join(tmpdir(), "honest-"));
  try {
    execFileSync("git", ["init", "--quiet", box]);
    const honest = (...args: string[]) =>
      spawnSync("node", ["scripts/honest.mjs", ...args], {
        encoding: "utf8",
        env: { ...process.env, GIT_DIR: join(box, ".git"), GIT_WORK_TREE: process.cwd() },
      });
    const build = honest(),
      push = honest("--push");
    expect(build.stdout).toContain("does not know origin/main");
    expect(build.status, build.stderr).toBe(0);
    expect(push.stderr).toContain("The published site is not known here");
    expect(push.status).toBe(1);
  } finally {
    rmSync(box, { recursive: true, force: true });
  }
}, 30_000);
