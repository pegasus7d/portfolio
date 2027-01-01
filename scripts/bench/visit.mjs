/** One run of one job in a browser of its own, without a window: node scripts/bench/visit.mjs <address> <job> '{"slower":4}' */
import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";
import { hidden, lighthouse } from "./chrome.mjs";
import { JOBS } from "./jobs.mjs";
import { countRenders, probe } from "./probe.mjs";

const [, , url, job, options = "{}"] = process.argv;
const own = { hidden, lighthouse }[job];
if (own) {
  console.log(JSON.stringify(await own({ url }, JSON.parse(options))));
  process.exit();
}
// The real graphics chip. Drawn by the processor, the site shows its flat version.
const chip = [
  "--enable-gpu",
  "--ignore-gpu-blocklist",
  ...(process.platform === "darwin" ? ["--use-angle=metal"] : []),
];
const server = await chromium.launchServer({ headless: true, args: chip }),
  browser = await chromium.connect(server.wsEndpoint());
/** All programs of this one browser together, in MB */
const processMB = () => {
  const rows = execFileSync("ps", ["-Ao", "pid=,ppid=,rss="], { encoding: "utf8" })
    .trim()
    .split("\n")
    .map((l) => l.trim().split(/\s+/).map(Number));
  const ours = new Set([server.process().pid]);
  for (let before = 0; before !== ours.size;) {
    before = ours.size;
    for (const [pid, parent] of rows) if (ours.has(parent)) ours.add(pid);
  }
  return Math.round(rows.filter(([pid]) => ours.has(pid)).reduce((sum, [, , kb]) => sum + kb, 0) / 1024);
};
try {
  console.log(JSON.stringify(await JOBS[job]({ browser, probe, countRenders, url, processMB }, JSON.parse(options))));
} finally {
  await browser.close();
  await server.close();
}
