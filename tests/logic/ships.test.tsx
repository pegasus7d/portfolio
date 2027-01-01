import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import Aboard from "@/components/projects/Aboard";
import { getProjectSlugs } from "@/lib/content";

test("every project has its ship", () => {
  for (const slug of getProjectSlugs())
    expect(renderToStaticMarkup(<Aboard slug={slug} />), slug).toContain(`/world/${slug}-wide-`);
});

test("a project without a ship stops us here, and for a visitor the page goes on without a picture", () => {
  const { env } = process as { env: Record<string, string | undefined> },
    mode = env.NODE_ENV;
  expect(() => renderToStaticMarkup(<Aboard slug="new" />)).toThrow('The project "new" has no ship');
  env.NODE_ENV = "production";
  try {
    expect(renderToStaticMarkup(<Aboard slug="new" />)).toBe("");
  } finally {
    env.NODE_ENV = mode;
  }
});
