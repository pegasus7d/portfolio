/**
 * Makes the still pictures of our world, on this Mac and not at a visitor. Light is followed through the real 3D world.
 *
 * node scripts/render.mjs <place> <width>x<height> <rounds> <picture.png> [the same four for another picture ...]
 *
 * The places are in scripts/render/places.mjs. Put `busy run browser:2 --` in front: it uses the graphics chip. Each picture
 * gets at most 45 seconds in one call. Then its light is put away, and the next call goes on from there. It starts from
 * nothing by itself when the code or the place has changed. When somebody pushes it stops, because that needs the whole Mac.
 *
 * SECONDS=20               a shorter time for each picture
 * CHANGE='{"lens":30}'     tries something without writing it down. "look" in it changes the tones only, and needs no new light
 * LIVE=1                   the live 3D of the home page from the same place instead, to compare the two
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { develop } from "./render/develop.mjs";
import { PLACES } from "./render/places.mjs";

const words = process.argv.slice(2),
  jobs = [];
for (let i = 0; i < words.length; i += 4) {
  const [name, size = "", rounds, picture] = words.slice(i, i + 4),
    [wide, high] = size.split("x").map(Number);
  jobs.push({ name, size, wide, high, most: Number(rounds), picture });
}
if (!jobs.length || jobs.some((j) => !j.picture || !j.wide || !j.high || !j.most)) {
  console.error("Say what to make: node scripts/render.mjs deck 1440x900 64 picture.png");
  process.exit(1);
}
/** A push runs every check on this Mac. The pictures can wait. Only the check itself counts, not a shell that waits for it. */
const pushing = () => spawnSync("pgrep", ["-f", "^([^ ]*/)?node [^ ]*scripts/ci[.]mjs"]).status === 0;
if (pushing()) {
  console.error("Somebody is pushing, and that needs the whole Mac. No picture was written. Call it again later.");
  process.exit(1);
}

const CACHE = "node_modules/.cache/render",
  { look: tones, ...change } = JSON.parse(process.env.CHANGE ?? "{}"),
  seconds = Number(process.env.SECONDS ?? 45);
mkdirSync(CACHE, { recursive: true });
const built = spawnSync(
  "bun",
  [
    "build",
    fileURLToPath(new URL("./render/page.mjs", import.meta.url)),
    "--target=browser",
    "--outfile",
    `${CACHE}/page.js`,
  ],
  { encoding: "utf8" },
);
if (built.status) {
  console.error(built.stderr);
  process.exit(1);
}
const code = readFileSync(`${CACHE}/page.js`);
/** Where the light of a picture is kept. A change of the code or of its own place makes it another picture; a change of another place does not. */
const drawing = code
  .toString()
  .split(/^(?=\/\/ \S+\.\w+$)/m)
  .filter((part) => !/^\/\/ scripts\/render\/(places|live|ship\/own\/\w+)\.mjs/.test(part))
  .join("");
for (const job of jobs) {
  if (!PLACES[job.name]) {
    console.error(`There is no place "${job.name}". These exist: ${Object.keys(PLACES).join(", ")}.`);
    process.exit(1);
  }
  const own = JSON.stringify({ ...PLACES[job.name], ...change }, (_, v) => (typeof v === "function" ? String(v) : v));
  job.stored = `${CACHE}/${job.name}-${job.size}-${createHash("sha1").update(drawing).update(own).digest("hex").slice(0, 12)}.light`;
}

const server = createServer((request, answer) => {
  const [, number = -1, layer] = /^\/light\/(\d+)\/([012])$/.exec(request.url) ?? [],
    job = jobs[number],
    one = job ? job.wide * job.high * 16 : 0;
  // The three layers wait beside the old light until the last one is here, so a stop in the middle spoils nothing
  if (job && request.method === "PUT") {
    const parts = [];
    request.on("data", (d) => parts.push(d));
    request.on("end", () => {
      writeFileSync(`${job.stored}.new`, Buffer.concat(parts), { flag: layer === "0" ? "w" : "a" });
      if (layer === "2") renameSync(`${job.stored}.new`, job.stored);
      answer.end();
    });
    return;
  }
  if (job) {
    createReadStream(job.stored, { start: one * layer, end: one * (Number(layer) + 1) - 1 }).pipe(answer);
    return;
  }
  if (/^\/icons\/[\w-]+\.svg$/.test(request.url)) {
    answer.setHeader("content-type", "image/svg+xml");
    answer.end(readFileSync(`public${request.url}`));
    return;
  }
  answer.setHeader("content-type", request.url === "/page.js" ? "text/javascript" : "text/html");
  answer.end(request.url === "/page.js" ? code : '<!doctype html><script type="module" src="/page.js"></script>');
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const home = `http://127.0.0.1:${server.address().port}`,
  browser = await chromium.launch({
    args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])],
  });

const inPercent = (place) => place.map((v) => `${Math.round(v * 100)}%`).join(" ");

async function collect({ name, wide, high, most, picture, stored }, number) {
  const page = await browser.newPage();
  page.on("console", (m) => console.warn(`The page says: ${m.text()}`));
  page.on("pageerror", (e) => console.error(`The page broke: ${e.message}`));
  await page.goto(home);
  await page.waitForFunction(() => window.ready, null, { timeout: 15_000 });
  if (process.env.LIVE) {
    writeFileSync(
      picture,
      Buffer.from(
        (await page.evaluate(([n, w, h, c]) => window.live(n, w, h, c), [name, wide, high, change])).split(",")[1],
        "base64",
      ),
    );
    await page.close();
    return;
  }
  const facts = await page.evaluate(
      ([n, w, h, c, before]) => window.build(n, w, h, c, before),
      [name, wide, high, change, existsSync(stored) ? `/light/${number}` : undefined],
    ),
    began = Date.now();
  let done = facts.rounds;
  while (done < most && Date.now() < began + seconds * 1000 && !pushing())
    done = await page.evaluate(([m, t]) => window.more(m, t), [most, 4000]);
  const each = (Date.now() - began) / Math.max(1, done - facts.rounds) / 1000;
  if (done > facts.rounds) await page.evaluate((to) => window.hand(to), `${home}/light/${number}`);
  await page.close();
  if (PLACES[name].ship && facts.light.some((v) => v < 0.02 || v > 0.98))
    console.warn(
      `${name}: the lighthouse is not in this picture.\n    Why: it is the way home, and docs/WORLD.md asks for it in every place.\n    Fix: change "look", "lens" or "turned" of this place in scripts/render/places.mjs.`,
    );
  console.log(
    `${name} ${wide}x${high}: ${facts.triangles} triangles and ${facts.lamps} lamps, ready in ${facts.seconds.toFixed(1)} s. ${done} of ${most} rounds, ${each.toFixed(2)} s each${done < most ? ". Call it again to go on." : ""}\n  The lighthouse is at ${inPercent(facts.light)}, the nearest lamp at ${inPercent(facts.flame)}`,
  );
}
// The chip is given back first. Developing needs only the processor.
try {
  for (const [i, job] of jobs.entries()) if (!pushing()) await collect(job, i);
} finally {
  await browser.close();
  server.close();
}
if (!process.env.LIVE)
  for (const { stored, wide, high, picture } of jobs) {
    if (!existsSync(stored)) {
      console.error(`${picture} has no light yet: a push began first. Call it again later.`);
      process.exitCode = 1;
      continue;
    }
    const raw = readFileSync(stored);
    await sharp(develop(new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4), wide, high, tones), {
      raw: { width: wide, height: high, channels: 3 },
    })
      .png()
      .toFile(picture);
    console.log(`Wrote ${picture}`);
  }
