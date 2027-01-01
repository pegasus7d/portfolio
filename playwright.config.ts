import { defineConfig, devices } from "@playwright/test";
import type { Visitor } from "@/tests/e2e/site";

const PORT = Number(process.env.PORT ?? 3700),
  HOME = `http://localhost:${PORT}`;
const serve = `node_modules/.bin/next start -p ${PORT}`;
/** The real graphics chip, also without a window. Drawn by the processor instead, six pages at once make the whole computer slow. */
const CHIP = [
  "--enable-gpu",
  "--ignore-gpu-blocklist",
  ...(process.platform === "darwin" ? ["--use-angle=metal"] : []),
];
/** These look at the 3D world itself */
const WORLD = ["**/3d*.e2e.ts", "**/scroll.e2e.ts"];
const desktop = { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, launchOptions: { args: CHIP } };

/** Browser tests. They end in .e2e.ts, so `bun test` does not pick them up. */
export default defineConfig<Visitor>({
  testDir: "tests/e2e",
  testMatch: "**/*.e2e.ts",
  outputDir: "node_modules/.cache/e2e",
  snapshotPathTemplate: "{testDir}/golden/{arg}{ext}",
  fullyParallel: true,
  // A test that passes the second time hides a real problem
  retries: 0,
  // Other work goes on at the same time on this computer. Measured with 233 tests on 1 Jan 2027: 2 workers 3.5 min, 3 workers
  // 3.2 min, 4 workers 2.6 min, but then nothing else could be done. Six pages at once once made it stand still.
  workers: 3,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: { baseURL: HOME, headless: true, screenshot: "only-on-failure" },
  projects: [
    // Most tests see the flat picture, which draws the same everywhere. The 3D scenes have their own files.
    { name: "flat", testIgnore: WORLD, use: { ...desktop, device: "weak" } },
    { name: "3d", testMatch: WORLD, use: { ...desktop, device: "strong" } },
  ],
  webServer: {
    // Always a fresh build: an old one would test yesterday's code. BUILT=1 skips it when the build was just made.
    command: process.env.BUILT ? serve : `node_modules/.bin/next build && ${serve}`,
    url: HOME,
    // For the coverage the server writes down what ran when it is asked to stop. On a busy computer that takes a while. See scripts/health/ran.mjs
    env: process.env.COVERAGE ? { NODE_V8_COVERAGE: "node_modules/.cache/ran" } : {},
    gracefulShutdown: { signal: "SIGTERM", timeout: 30_000 },
    timeout: 120_000,
  },
});
