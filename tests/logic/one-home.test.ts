import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import resume from "@/components/resume/resume.json";
import { EMAIL, GITHUB, LINKEDIN, plainAddress } from "@/lib/address";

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
