/** Everything that is measured, and how the runs are kept. Each line runs in a browser of its own. */
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const names = (kind) =>
  readdirSync(`content/${kind}`)
    .filter((f) => f.endsWith(".md"))
    .map((f) => `/${kind}/${f.slice(0, -3)}`)
    .sort();
const MAIN = { home: "/", project: "/projects/cimba", post: "/blog/building-intentflow" }; // the same as PAGES in jobs.mjs
export const CHAPTERS = ["intro", "about", "projects", "skills", "graph", "contact"];

/**
 * `quiet` needs a quiet computer, because it measures time. The others count things that do not depend on time.
 * What decides a comparison has 5 runs. What only shows the size of something has 1 or 2, and the table says so.
 */
export const PLAN = [
  { key: "lighthouse home phone", job: "lighthouse", options: { page: "/", device: "phone" }, quiet: true, times: 5 },
  ...[1, 4].map((slower) => ({
    key: `scroll ${slower}x`,
    job: "scroll",
    options: { device: "computer", slower },
    quiet: true,
    times: 5,
  })),
  { key: "press 4x", job: "press", options: { slower: 4 }, quiet: true, times: 5 },
  ...Object.keys(MAIN).flatMap((page) =>
    ["4g", "slow3g"].map((net) => ({
      key: `load ${page} ${net}`,
      job: "load",
      options: { page, device: "phone", net },
      quiet: true,
      times: 5,
    })),
  ),
  ...[1, 4].map((slower) => ({ key: `trip ${slower}x`, job: "trip", options: { slower }, quiet: true, times: 1 })),
  { key: "drawn", job: "scroll", options: { device: "computer", slower: 1, renders: true }, times: 2 },
  { key: "memory", job: "memory", options: {}, quiet: true, times: 5 },
  // Three at once, because each needs half a minute of doing nothing
  ...[CHAPTERS.slice(0, 3), CHAPTERS.slice(3)].map((chapters) => ({
    key: `rest ${chapters[0]}`,
    job: "rest",
    options: { chapters },
    times: 2,
  })),
  { key: "hidden", job: "hidden", options: {}, times: 2 },
  { key: "bytes", job: "bytes", options: { pages: ["/", "/blog", ...names("projects"), ...names("blog")] }, times: 2 },
];

const FILE = path.resolve(".health/bench.jsonl");
/** Every run is one line, also the ones that do not count, so a stopped measurement goes on where it was */
export const runs = () =>
  existsSync(FILE)
    ? readFileSync(FILE, "utf8")
        .trim()
        .split("\n")
        .filter(Boolean)
        .map((l) => JSON.parse(l))
    : [];
export function keep(run) {
  mkdirSync(path.dirname(FILE), { recursive: true });
  appendFileSync(FILE, `${JSON.stringify(run)}\n`);
}
const timed = new Set(PLAN.filter((p) => p.quiet).map((p) => p.key));
/** A disturbed run is not used when it measured time. A run with an error on the page is kept, and counted as an error. */
export const counts = (run) => Boolean(run.result) && !(timed.has(run.key) && run.disturbed.length);
