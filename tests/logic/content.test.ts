import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type * as Content from "@/lib/content";
import { shortDate } from "@/lib/date";

/** The content readers with a small made-up blog: the order, the names in the address, and what stays hidden */
const home = process.cwd(),
  made = mkdtempSync(path.join(tmpdir(), "portfolio-content-"));
const post = (name: string, date: string, more = "") =>
  writeFileSync(
    path.join(made, "content/blog", name),
    `---\ntitle: "${name}"\ndate: "${date}"\ntags: ["AI"]\nsummary: "Short."\n${more}---\n\n| a | b |\n|---|---|\n| 1 | 2 |\n`,
  );
let content: typeof Content;

beforeAll(async () => {
  mkdirSync(path.join(made, "content/blog"), { recursive: true });
  post("old.md", "2025-12-31");
  post("new.md", "2026-03-01", 'slug: "another-address"\n');
  post("secret.md", "2026-04-01", "draft: true\n");
  writeFileSync(path.join(made, "content/blog/notes.txt"), "not a post");
  // The readers look in the folder they were started in
  process.chdir(made);
  content = await import("@/lib/content");
  process.chdir(home);
});
afterAll(() => rmSync(made, { recursive: true, force: true }));

test("the newest post comes first, and a draft is not in the list", () => {
  expect(content.getPostSlugs()).toEqual(["another-address", "old"]);
});
test("a post is found by its address, with its table as a table", async () => {
  expect((await content.getPostBySlug("another-address"))?.html).toContain("<td>1</td>");
  expect((await content.getPostBySlug("old"))?.title).toBe("old.md");
  // Its file is called new.md, but the address in the file counts
  expect(await content.getPostBySlug("new")).toBeNull();
});
test("without any projects the list is empty, and nothing breaks", () => {
  expect(content.getAllProjects()).toEqual([]);
});
test("a date is the same day for every reader, wherever they live", () => {
  const before = process.env.TZ;
  for (const zone of ["America/Los_Angeles", "Asia/Tokyo"]) {
    process.env.TZ = zone;
    expect(shortDate("2026-03-01")).toBe("1 Mar 2026");
  }
  process.env.TZ = before ?? "";
  if (before === undefined) delete process.env.TZ;
});
