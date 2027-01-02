/** The second half of scripts/same.mjs: starts both builds on this computer, visits them, and tells what is different. */
import { spawn } from "node:child_process";
import path from "node:path";
import { freePort } from "../health/port.mjs";
import { compare, openBrowser } from "./visit.mjs";

/** Only this computer is ever visited, never the live site */
const servers = [];
process.on("exit", () => servers.forEach((s) => s.kill()));
async function serve(folder) {
  const port = await freePort(),
    address = `http://localhost:${port}`;
  servers.push(spawn("node_modules/.bin/next", ["start", "-p", String(port)], { cwd: folder, stdio: "ignore" }));
  for (let i = 0; i < 100; i++) {
    if (
      await fetch(address).then(
        (r) => r.ok,
        () => false,
      )
    )
      return address;
    await new Promise((done) => setTimeout(done, 200));
  }
  console.error(`The server for ${path.basename(folder)} did not start, so nothing was compared.`);
  return process.exit(1);
}
/** Visits both builds, tells every difference, and ends: with 1 when there is one */
export async function tell({ folders, commit, visits, spoil }) {
  const sides = [await serve(folders[0]), await serve(folders[1])];

  const browser = await openBrowser(),
    began = Date.now();
  /** Each kind of difference once, with the places where it was found */
  const told = new Map();
  let things = 0,
    passing = 0;
  for (const [setting, way] of visits) {
    const got = await compare(browser, sides, way, setting, spoil);
    things += got.things;
    passing += got.passing;
    for (const [thing, what, before, after] of got.found) {
      const text = before || after ? `${what}: ${before} -> ${after}` : what;
      told.set(text, [...(told.get(text) ?? []), `${setting.name}, ${way}, ${thing}`]);
    }
    console.warn(`${got.found.length ? "UNLIKE" : "same  "}  ${setting.name}  ${way}`);
  }
  await browser.close();

  const MOST = 40;
  for (const [text, places] of [...told].slice(0, MOST))
    console.log(`\n${text.slice(0, 300)}\n    ${places.length} times, first at ${places[0]}`);
  if (told.size > MOST)
    console.log(`\n${told.size - MOST} more kinds of differences are not shown here. Name one page to see them.`);
  if (passing)
    console.log(`\n${passing} differences were not there every time, so they are not counted: something drew late.`);
  console.log(
    `\n${told.size ? `${told.size} kinds of differences` : "No difference"} between ${commit} and your files: ${things} things in ${visits.length} visits, ${Math.round((Date.now() - began) / 1000)} s.`,
  );
  process.exit(told.size ? 1 : 0);
}
