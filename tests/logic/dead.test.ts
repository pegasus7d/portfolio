import { afterAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/** A tiny site with one dead thing of each kind, next to things that only look dead. The search has to tell them apart. */
const site = mkdtempSync(path.join(tmpdir(), "portfolio-dead-"));
afterAll(() => rmSync(site, { recursive: true, force: true }));
const FILES = {
  "package.json": JSON.stringify({ name: "tiny", dependencies: { next: "1", react: "1" } }),
  "tsconfig.json": JSON.stringify({ compilerOptions: { jsx: "react-jsx", paths: { "@/*": ["./*"] } } }),
  "app/layout.tsx":
    'import "./a.css";\nexport default function Layout({ children }: { children: string }) { return children; }\n',
  "app/page.tsx": [
    'import { used } from "@/lib/one";',
    "const SHOW = false;",
    "export default function Page() {",
    '  const side = used ? "left" : "right";',
    '  return <main className={`box side-${side}`}>{SHOW && <b>Hidden forever</b>}<img src="/used.webp" /></main>;',
    "}",
  ].join("\n"),
  "app/a.css": ".box { color: red; }\n.side-left { color: red; }\n/* .in-a-comment {} */\n.nobody { color: red; }\n",
  "lib/one.ts": "export const used = 1;\nexport const unusedExport = 2;\n",
  "lib/lonely.ts": "export const lonely = 1;\n",
  "docs/GUIDE.md":
    "Look in lib/moved-away.ts, or run `bun run no-such-check`. The text is shown by lib/one.ts.\n\n## Change log\n\nlib/long-ago.ts\n\n## Rules\n",
  "public/used.webp": "x",
  "public/forgotten.webp": "x",
};

test("each kind of dead code is found, and nothing that is used", () => {
  for (const [name, text] of Object.entries(FILES)) {
    mkdirSync(path.dirname(path.join(site, name)), { recursive: true });
    writeFileSync(path.join(site, name), text);
  }
  for (const name of ["scripts/dead.mjs", "scripts/dead", "eslint-rules"])
    cpSync(name, path.join(site, name), { recursive: true });
  // The exceptions of the real site do not belong to this one
  writeFileSync(
    path.join(site, "scripts/dead/exceptions.mjs"),
    'export const EXCEPTIONS = [{ where: "scripts/", why: "the search itself" }, { where: "eslint-rules/", why: "the search itself" }];\n',
  );
  symlinkSync(path.resolve("node_modules"), path.join(site, "node_modules"));
  const { status, stdout, stderr } = spawnSync("node", ["scripts/dead.mjs"], { cwd: site, encoding: "utf8" });
  expect(status, stderr).toBe(1);
  for (const dead of [
    "lib/lonely.ts",
    "unusedExport",
    "Hidden forever",
    ".nobody",
    "forgotten.webp",
    "lib/moved-away.ts",
    "bun run no-such-check",
  ])
    expect(stdout, "This is dead, but the search no longer finds it").toContain(dead);
  for (const alive of [
    ".box",
    "side-left",
    "in-a-comment",
    "lib/long-ago.ts",
    "lib/one.ts  (no such file",
    "used.webp  (",
  ])
    expect(stdout.replaceAll("forgotten.webp", ""), "This is used, but the search calls it dead").not.toContain(alive);
  // A second alone, but much longer when others use the computer too
}, 30_000);
