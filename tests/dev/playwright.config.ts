import { defineConfig } from "@playwright/test";
import built from "@/playwright.config";

// What ran here is not the built code that coverage knows
delete process.env.COVERAGE;
const PORT = process.env.PORT ?? "3700";

/** The same browsers and the same visitor as in the browser tests, but on the development server, where React speaks up. */
export default defineConfig({
  ...built,
  testDir: ".",
  projects: (built.projects ?? []).filter((p) => p.name === "3d").map((p) => ({ ...p, testMatch: "**/*.e2e.ts" })),
  webServer: {
    command: `node_modules/.bin/next dev -p ${PORT}`,
    cwd: "../..",
    url: `http://localhost:${PORT}/robots.txt`,
    timeout: 60_000,
  },
});
