import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import Aboard from "@/components/projects/Aboard";
import { getProjectSlugs } from "@/lib/content";

test("every project has its ship", () => {
  for (const slug of getProjectSlugs())
    expect(renderToStaticMarkup(<Aboard slug={slug} />), slug).toContain(`/world/${slug}-wide-`);
});

// What a visitor gets then stands in problems.test.ts: it is reported, and that counts for the whole run
test("a project without a ship stops us here", () => {
  expect(() => renderToStaticMarkup(<Aboard slug="new" />)).toThrow('The project "new" has no ship');
});
