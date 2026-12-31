/**
 * Do the tests really notice a mistake? This makes one deliberate mistake at a time in important code and runs
 * the test that should catch it. A mistake that no test notices is a hole in the tests, and fails this script.
 * It works in a copy in the temporary folder, so your own files are never touched.
 *
 * bun run test:mutants            all of them, about five minutes
 * bun run test:mutants resume     only those with "resume" in their name
 * PORT=3702 bun run test:mutants  when somebody else is already using it
 */
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { mistakes } from "./health/read.mjs";
import { load, print, save } from "./health/saved.mjs";

/** `test` is "logic", or the title of a browser test. `from` must be in the file exactly once. */
const MISTAKES = [
  { name: "light falls on a box before React has it", file: "components/world/boxes.ts", from: "for (const el of all) {", to: "for (const el of document.querySelectorAll<HTMLElement>(\".lit\")) {", test: "no light falls on a box before React has it" },
  { name: "two career cards are visible at once", file: "components/world/boxes.css", from: "opacity var(--time-fast) ease var(--time-out), visibility 0s var(--time-out); }\n.box-one", to: "opacity var(--time-fast) ease, visibility 0s; }\n.box-one", test: "one content at a time in the box: career card" },
  { name: "new words come before the old ones have left", file: "hooks/useTurn.ts", from: "return { shown, leaving: shown !== wanted };", to: "return { shown: wanted, leaving: false };", test: "one content at a time in the box: ranked card" },
  { name: "a box keeps the size of its tallest content", file: "components/world/Lit.tsx", from: "style={high ? { height: high } : undefined}", to: "style={high ? { minHeight: high } : undefined}", test: "the career card is only as tall as its words" },
  { name: "the glass is too clear to read on", file: "components/world/boxes.css", from: "background: linear-gradient(180deg, var(--glass-deep-high), var(--glass-deep-low));", to: "background: none;", test: "words on night glass can always be read" },
  { name: "the beam stays on a box when the world is gone", file: "components/lighthouse/lantern.ts", from: "    boxes.stop();\n", to: "", test: "the real light moves over a box" },
  { name: "ships may pass through each other", file: "components/harbour/traffic.ts", from: "const CLEAR = 12.2;", to: "const CLEAR = 5;", test: "logic" },
  { name: "ships ignore who is already in a berth", file: "components/harbour/traffic.ts", from: "return false; return true; });", to: "return true; return true; });", test: "logic" },
  { name: "ships only look at where others were", file: "components/harbour/traffic.ts", from: "Math.max(0, Math.min(1, -(px * vx + pz * vz) / s))", to: "0", test: "logic" },
  { name: "ships follow their route too slowly", file: "components/harbour/traffic.ts", from: "Math.exp(-dt * 6)", to: "Math.exp(-dt * 0.1)", test: "logic" },
  { name: "the boat leaves its line on the career chart", file: "components/play/chart.ts", from: "3 * u * u * t * b[k] +", to: "3 * u * t * t * b[k] +", test: "the boat stays on its route on the wide" },
  { name: "the resume forgets where the keyboard was", file: "components/resume/sheet.ts", from: "from.focus({ preventScroll: true });", to: "from.blur();", test: "the resume keeps the keyboard inside" },
  { name: "the resume lets the keyboard out", file: "components/resume/sheet.ts", from: "if (next) { e.preventDefault(); next.focus(); }", to: "if (next) from?.isConnected;", test: "the resume keeps the keyboard inside" },
  { name: "the trip does not listen to a scroll on its own button", file: "components/journey/trip.ts", from: "e.type !== \"wheel\" && !(", to: "!(", test: "a scroll stops the trip" },
  { name: "the demo hand looks for the wrong words", file: "components/demos/player.ts", from: "b.textContent.trim().startsWith(press)", to: "b.textContent.trim() === press", test: "reaches the end: ask-cimba-test-infra" },
  { name: "the trip stands still after a press", file: "components/journey/trip.ts", from: "if (at < FIRST_WORDS.stay) return 0.024;", to: "if (at < FIRST_WORDS.stay) return 0.0001;", test: "the page moves at once when the trip starts" },
  { name: "a turned phone lands in another chapter", file: "components/journey/hold.ts", from: "rest + place.share * el.offsetHeight", to: "window.scrollY", test: "a window that changes size keeps the reader in the same place" },
  { name: "the first view reaches under the bar", file: "components/world/scene.css", from: "--bar-room: 104px; --scene:", to: "--bar-room: 0px; --scene:", test: "a phone, 390x844" },
  { name: "the career card stands below its map again", file: "components/world/scene.css", from: ".vy { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);", to: ".vy { display: grid; grid-template-columns: minmax(0, 1fr);", test: "a laptop, 1300x860" },
  { name: "sections wait for a place that has moved", file: "hooks/useEntrance.ts", from: "if (!entry.isIntersecting) return;", to: "if (!entry.isIntersecting || window.scrollY > 0) return;", test: "every section is seen after a jump" },
  { name: "a section is pushed away after a jump", file: "lib/journey.ts", from: "if (Math.abs(off) > 4) el.scrollIntoView", to: "if (Math.abs(off) > 9999) el.scrollIntoView", test: "a section stays in place when a part above it grows late" },
  { name: "the opening stays on top of the map", file: "components/lighthouse/flight.ts", from: "\"--intro-seen\": seen(intro)", to: "\"--intro-seen\": seen(1)", test: "the opening is gone when the map is opened" },
  { name: "a menu link only works on the home page", file: "components/layout/Navbar.tsx", from: "href: \"/#skills\"", to: "href: \"#skills\"", test: "the link to Skills" },
  { name: "the space bar only scrolls past the chest", file: "components/resume/ResumeLink.tsx", from: "e.preventDefault(); e.currentTarget.click(); };", to: "};", test: "the space bar opens it" },
  { name: "the chest forgets that it was opened", file: "components/resume/ResumeLink.tsx", from: "tell({ chest: { open: false, found: true } });", to: "tell({ chest: { open: false, found: false } });", test: "a press opens it, and it stays ajar" },
  { name: "the page takes a reader along when the world gives up", file: "components/world/course.ts", from: "if (Math.abs(off) > 1) window.scrollBy", to: "if (Math.abs(off) > 99999) window.scrollBy", test: "a reader keeps their place" },
  { name: "what plays in view goes on out of view", file: "hooks/useInView.ts", from: "        leave();\n", to: "", test: "a story waits for the reader" },
  { name: "something in view never starts", file: "hooks/useInView.ts", from: "stop = begin();", to: "stop = undefined;", test: "a story waits for the reader" },
  { name: "a timer goes on beside the new one", file: "hooks/useTimer.ts", from: "{ stop(); id = setInterval", to: "{ id = setInterval", test: "a second press starts the demo again" },
  { name: "a timer goes on after its part has left", file: "hooks/useTimer.ts", from: "useEffect(() => timer.stop, [timer]);", to: "useEffect(() => {}, [timer]);", test: "a timer stops when its part leaves the page" },
  { name: "the width is measured only once", file: "hooks/useWidth.ts", from: "setWidth(el.clientWidth)", to: "setWidth((w) => w || el.clientWidth)", test: "a film fits its card" },
  { name: "nobody looks where the page is at the start", file: "hooks/useScroll.ts", from: "    onChange();\n", to: "", test: "a page opened half way" },
  { name: "nobody follows the scroll", file: "hooks/useScroll.ts", from: "window.addEventListener(\"scroll\", onChange, { passive: true });", to: "", test: "the bar names the page" },
  { name: "nobody follows the size of the window", file: "hooks/useScroll.ts", from: "window.addEventListener(\"resize\", onChange);", to: "", test: "when the window changes size" },
];

const wanted = MISTAKES.filter((m) => m.name.includes(process.argv[2] ?? "") || m.test.includes(process.argv[2] ?? ""));
if (!wanted.length) { console.error(`No mistake has "${process.argv[2]}" in its name.`); process.exit(1); }

const copy = mkdtempSync(path.join(tmpdir(), "portfolio-mutants-"));
const clean = () => rmSync(copy, { recursive: true, force: true });
process.on("exit", clean);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(1));

for (const name of readdirSync(".")) {
  if ([".git", ".next"].includes(name)) continue;
  // On a Mac this takes no extra space: both folders share the files until one is changed
  if (process.platform === "darwin") spawnSync("cp", ["-Rc", name, copy]);
  else cpSync(name, path.join(copy, name), { recursive: true, verbatimSymlinks: true });
}

/** Runs one test in the copy: did it pass, did it fail, and what did it say */
function run(test) {
  const [command, args] = test === "logic" ? ["bun", ["test", "tests/logic"]] : ["node_modules/.bin/playwright", ["test", "-g", test, "--max-failures=1"]];
  const { status, stdout, stderr } = spawnSync(command, args, { cwd: copy, encoding: "utf8", env: { ...process.env, BUILT: "", COVERAGE: "", PORT: process.env.PORT ?? "3701" } });
  const said = stdout + stderr;
  if (status === 0) return { result: "passes" };
  // The test itself has to fail. A build that breaks or a browser that is missing proves nothing.
  const failed = /^\s*[1-9]\d* (failed|fail)\b/m.test(said), why = said.match(/^\s*(?:\w*Error|error): .+/m)?.[0].trim().slice(0, 160), which = said.match(/^ {2}1\) (.+)/m)?.[1];
  return failed && why ? { result: "fails", why, which } : { result: `could not run:\n${said.slice(-1500)}` };
}

const code = print();
const noticed = [];
let proven = true;
let holes = 0;
const complain = (text) => { holes++; console.error(text); };
for (const { name, file, from, to, test } of wanted) {
  const target = path.join(copy, file), good = readFileSync(target, "utf8");
  if (good.split(from).length !== 2) { complain(`OLD     ${name}: ${file} no longer has "${from}" exactly once. Update this mistake in scripts/mutants.mjs.`); continue; }
  const began = Date.now();
  writeFileSync(target, good.replace(from, () => to));
  const { result, why } = run(test);
  writeFileSync(target, good);
  const seconds = `${Math.round((Date.now() - began) / 1000)} s`;
  if (result === "fails") noticed.push(name);
  if (result === "fails") console.warn(`caught  ${name} (${seconds})\n        ${why}`);
  else complain(result === "passes" ? `MISSED  ${name}: the test "${test}" still passes. Make it check this, or it protects nothing.` : `ERROR   ${name}: ${result}`);
}
// Without a mistake the same tests must pass, or "caught" means nothing
for (const test of holes ? [] : new Set(wanted.map((m) => m.test === "logic" ? "logic" : "(" + wanted.filter((w) => w.test !== "logic").map((w) => w.test).join("|") + ")"))) {
  const { result, why = "", which = "" } = run(test);
  if (result !== "passes") proven = false;
  if (result !== "passes") complain(`The tests fail without any mistake too, so this run proves nothing: ${result}\n        ${which}\n        ${why}`);
}
// For `bun run health`. A part of the list may run alone, so what earlier runs did with the same code counts too.
const last = load("mistakes"), old = last?.print === code ? last : { noticed: [], tried: [] }, now = wanted.map((m) => m.name);
const joined = (before, new_) => MISTAKES.map((m) => m.name).filter((n) => (now.includes(n) ? new_ : before).includes(n));
const caught = joined(old.noticed, proven ? noticed : []), tried = joined(old.tried, proven ? now : []);
save("mistakes", { ...mistakes(caught.length, tried.length, MISTAKES.length), noticed: caught, tried }, code);
if (holes) process.exit(1);
console.warn(`All ${wanted.length} mistakes were caught, and the tests pass without them.`);
