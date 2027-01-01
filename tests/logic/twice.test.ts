import { afterAll, beforeAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/** A tiny site with planted copies, next to parts that only look alike. The search has to tell them apart. */
const site = mkdtempSync(path.join(tmpdir(), "portfolio-twice-"));
const put = (name: string, text: string) => {
  mkdirSync(path.dirname(path.join(site, name)), { recursive: true });
  writeFileSync(path.join(site, name), text);
};
const search = (...args: string[]) => {
  const { status, stdout, stderr } = spawnSync("node", ["scripts/twice.mjs", ...args], { cwd: site, encoding: "utf8" });
  return { status, said: stdout + stderr };
};

const TOTAL =
  "export function total(orders: Order[]) {\n  let sum = 0;\n  for (const order of orders) if (order.paid) sum += order.price * order.count;\n  return Math.round(sum * 100) / 100;\n}\n";
const HOOK =
  "export function useSize() {\n  const ref = useRef(null);\n  const [size, setSize] = useState(0);\n  useEffect(() => {\n    const watch = new ResizeObserver(() => setSize(ref.current.clientWidth));\n    watch.observe(ref.current);\n    return () => watch.disconnect();\n  }, []);\n  return [ref, size];\n}\n";
const CARD =
  "display: flex; gap: 8px; padding: 16px; color: red; font-size: 14px; border-radius: 8px; background: blue;";

const BLOCK =
  'const start = list.filter(Boolean).map((one) => one.trim());\n  const end = [...start].reverse().join(", ");\n  if (!end.length || end.startsWith("#")) return "";\n  console.warn(end.toUpperCase(), start.length, list.length);\n';
const MINUTE = 60_000; // Each search is a program of its own, and slow when others use the computer too

beforeAll(() => {
  for (const name of ["scripts/twice.mjs", "scripts/twice"]) cpSync(name, path.join(site, name), { recursive: true });
  put("scripts/twice/known.mjs", "export const KNOWN = [];\n");
  put("package.json", "{}");
  symlinkSync(path.resolve("node_modules"), path.join(site, "node_modules"));
  put("components/shop.ts", TOTAL);
  put("components/one.ts", `export function one(list) {\n  ${BLOCK}  return end;\n}\n`);
  put("components/card.css", `.card { ${CARD} }\n`);
  put("hooks/useSize.ts", `/** How wide an element is. */\n${HOOK}`);
  put(
    "lib/dark.ts",
    '/** True for a dark screen. */\nexport const isDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;\n',
  );
});
afterAll(() => rmSync(site, { recursive: true, force: true }));

test(
  "two that only look alike pass",
  () => {
    // The same steps as total(), but it asks for other things: this is another function
    put(
      "components/lowest.ts",
      "export function lowest(points) {\n  let sum = 0;\n  for (const point of points) if (point.seen) sum += point.height * point.width;\n  return Math.floor(sum * 100) / 100;\n}\n",
    );
    // Like the hook, but it watches something else
    put(
      "components/seen.ts",
      HOOK.replace("useSize", "useSeen")
        .replace("ResizeObserver", "IntersectionObserver")
        .replaceAll("ref", "box")
        .replaceAll("watch", "eye")
        .replaceAll("setSize", "setSeen"),
    );
    put(
      "components/lists.tsx",
      "export const A = ({ list }) => <ul>{list.map((x) => <li key={x}>{x}</li>)}</ul>;\nexport const B = ({ all }) => <ol>{all.map((y) => <li key={y}>{y}</li>)}</ol>;\n",
    );
    // Small things that every page has
    put(
      "components/list.css",
      ".row { display: flex; gap: 8px; padding: 16px; }\n.line { display: flex; gap: 8px; padding: 16px; }\n",
    );
    const { status, said } = search("--write");
    expect(said).toContain("Clean: nothing is written twice.");
    expect(status).toBe(0);
    expect(readFileSync(path.join(site, "docs/SHARED.md"), "utf8")).toContain(
      "| `useSize` | How wide an element is. | `hooks/useSize.ts` |",
    );
  },
  MINUTE,
);

test(
  "every planted copy is found, with both places and what to use",
  () => {
    // Other names, other words, other numbers, and written as an arrow
    put(
      "components/bill.ts",
      "// Something else\nexport const bill = (rows) => {\n  let all = 5;\n  for (const row of rows) if (row.paid) all += row.price * row.count;\n  return Math.round(all * 10) / 10;\n};\n",
    );
    // A whole hook, only its inside, and a small one that asks for exactly the same
    put("components/Box.tsx", HOOK.replace("useSize", "useBoxWidth").replaceAll("watch", "eye"));
    const inside = HOOK.split("\n").slice(3, 8).join("\n").replaceAll("setSize", "setWide").replaceAll("ref", "box");
    put(
      "components/Panel.tsx",
      `export function Panel() {\n  const box = useRef(null);\n  const [wide, setWide] = useState(0);\n${inside}\n  return <div ref={box}>{wide}</div>;\n}\n`,
    );
    put("components/still.ts", 'const quiet = () => window.matchMedia("(prefers-color-scheme: dark)").matches;\n');
    // The middle of a function, and a block of style under another selector with other spaces
    put("components/two.ts", `export function two(list, more) {\n  more();\n  ${BLOCK}  return [end, more];\n}\n`);
    put("components/note.css", `/* new */\n.note {\n  ${CARD.replaceAll("; ", ";\n  ").replaceAll(": ", ":")}\n}\n`);
    const { status, said } = search();
    expect(status).toBe(1);
    expect(said).toMatch(/components\/bill\.ts:2 {2}bill\n {2}components\/shop\.ts:1 {2}total/);
    for (const place of ["components/Box.tsx:1", "components/Panel.tsx:4"]) expect(said).toContain(place);
    expect(said).toContain("use useSize from hooks/useSize.ts");
    expect(said).toMatch(/components\/still\.ts:1 {2}quiet[\s\S]*?use isDark from lib\/dark\.ts/);
    expect(said).toMatch(/components\/one\.ts:2 {2}one\n {2}components\/two\.ts:3 {2}two/);
    expect(said).toMatch(/components\/card\.css:1 {2}\.card\n {2}components\/note\.css:3 {2}\.note/);
    for (const name of ["bill.ts", "Box.tsx", "Panel.tsx", "still.ts", "two.ts", "note.css"])
      rmSync(path.join(site, "components", name));
  },
  MINUTE,
);

test(
  "a copied step in a test gets the name of the helper to use, and a part of the site never does",
  () => {
    const open =
      'async (page, name) => {\n  await page.goto("/");\n  await page.getByRole("button", { name }).click();\n}';
    put("tests/e2e/site.ts", `/** Opens a box by its button. */\nexport const openBox = ${open};\n`);
    put("tests/e2e/menu.e2e.ts", `test("the menu opens", ${open.replaceAll("page", "tab")});\n`);
    const { said } = search("--write");
    expect(said).toMatch(
      /tests\/e2e\/menu\.e2e\.ts:1 {2}the menu opens\n {2}tests\/e2e\/site\.ts:2 {2}openBox\n.*use openBox from tests\/e2e\/site\.ts/,
    );
    expect(readFileSync(path.join(site, "docs/SHARED.md"), "utf8")).toMatch(
      /## For tests[\s\S]*\| `openBox` \| Opens a box by its button\. \|/,
    );
    // The same code in the site may not be sent to a file for tests
    rmSync(path.join(site, "tests/e2e/menu.e2e.ts"));
    put("components/robot.ts", `export const robot = ${open.replaceAll("page", "tab")};\n`);
    expect(search().said).not.toContain("use openBox");
    for (const name of ["components/robot.ts", "tests/e2e/site.ts"]) rmSync(path.join(site, name));
    search("--write");
  },
  MINUTE,
);

test(
  "the list of shared things must be new, and an exception that is not needed must go",
  () => {
    put("lib/fresh.ts", "/** Something new. */\nexport const fresh = 1;\n");
    put("scripts/twice/known.mjs", 'export const KNOWN = [{ places: ["components/shop.ts#total"], why: "gone" }];\n');
    const { status, said } = search();
    expect(status).toBe(1);
    expect(said).toContain("Twice: 2 things");
    expect(said).toMatch(
      /An exception that is no longer needed[\s\S]*list of what is already shared is old[\s\S]*bun run twice --write/,
    );
  },
  MINUTE,
);
