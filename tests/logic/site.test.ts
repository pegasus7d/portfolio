import { expect, test } from "bun:test";
import { siteFrom } from "@/lib/site";

test("the address of the site is its own domain when it has one, always without a slash at the end", () => {
  expect(siteFrom("https://debayan.dev/")).toBe("https://debayan.dev");
  expect(siteFrom(" https://debayan.dev ")).toBe("https://debayan.dev");
  for (const none of ["", "  ", undefined]) expect(siteFrom(none)).toBe("https://debayan.vercel.app");
});
