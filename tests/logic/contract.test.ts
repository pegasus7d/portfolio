import { expect, test } from "bun:test";
import { agreed, POST, PROJECT } from "@/lib/contract";

/** The top part of a content file is typed by hand. A slip must stop the build and say where it is, not leave a gap on the page. */
const post = { title: "A post", date: "2026-03-01", tags: ["AI"], summary: "Short." };
const project = { title: "A project", summary: "Short.", stack: ["Go"], date: "2026-03-01", status: "active" };
const wrong = (fields: object) => () => agreed("content/projects/x.md", fields, PROJECT);

test("a right file passes, with and without the fields that may be left out", () => {
  expect(agreed("x.md", post, POST).title).toBe("A post");
  expect(
    wrong({
      ...project,
      story: ["Problem", "Idea", "Result"],
      proof: [{ label: "Wait", before: 210, after: 55, from: "210 ms", to: "55 ms" }],
      featured: true,
    }),
  ).not.toThrow();
});

test("the message names the file, the field and what was found", () => {
  expect(wrong({ ...project, title: undefined })).toThrow(
    /content\/projects\/x\.md[\s\S]*title: must be words in quotes, but it is missing/,
  );
  expect(wrong({ ...project, proof: [{ label: "Wait", before: "210", after: 55, from: "a", to: "b" }] })).toThrow(
    /proof, number 1 → before: must be a number without quotes, but found "210"/,
  );
});

test("a typing slip in the name of a field is found", () => {
  expect(wrong({ ...project, outcom: "Faster" })).toThrow(/outcom: no such field/);
});

test("every problem of a file is told at once", () => {
  expect(wrong({ ...project, status: "done", stack: [], story: ["Only one"] })).toThrow(
    /stack[\s\S]*status|status[\s\S]*stack/,
  );
  expect(wrong({ ...project, story: ["Only one"] })).toThrow(/exactly 3 lines, but it has 1/);
});

test("a date must exist, and a slug must fit in an address", () => {
  // 30 February would quietly become 2 March on the page
  for (const date of ["2026-02-30", "1 Mar 2026", new Date("2026-03-01")])
    expect(wrong({ ...project, date })).toThrow(/date: must be a real date/);
  for (const slug of ["My Project", "a--b", "a/b", ""])
    expect(wrong({ ...project, slug })).toThrow(/slug: must be small letters/);
});
