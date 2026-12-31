import { mkdirSync, writeFileSync } from "node:fs";
import type { Page } from "@playwright/test";

/**
 * With COVERAGE=1, writes down which lines of our code ran in the browser during one test. Without it, the test runs as
 * always. `bun run ci` and `bun run health --full` turn it on, and scripts/health/coverage.mjs reads the result.
 */
export async function noteWhatRan(page: Page, name: string, test: () => Promise<void>) {
  if (!process.env.COVERAGE) return test();
  await page.coverage.startJSCoverage({ resetOnNavigation: false });
  await test();
  const result = (await page.coverage.stopJSCoverage()).map(({ url, functions }) => ({ url, functions }));
  mkdirSync("node_modules/.cache/ran", { recursive: true });
  writeFileSync(`node_modules/.cache/ran/${name}.json`, JSON.stringify({ result }));
}
