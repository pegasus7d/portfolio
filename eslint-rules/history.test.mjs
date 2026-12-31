/**
 * Proof that each house rule catches the bug it was written for, and leaves good code alone.
 *
 * CASES are real files from just before the commit that fixed them; the same file after the fix
 * must have fewer problems. SMALL ones are short copies of a bug, next to the right way to write it.
 * Run: bun run lint:proof
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import css from "@eslint/css";
import { Linter } from "eslint";
import nextVitals from "eslint-config-next/core-web-vitals";
import tseslint from "typescript-eslint";
import { cssRules, plainText, pluginRules, rules } from "./index.mjs";

const code = { ...rules, ...pluginRules(nextVitals.find((c) => c.plugins?.["jsx-a11y"]).plugins["jsx-a11y"]) };

/** [rule, commit that fixed it, file, what went wrong]. "added" and "today": it came with that commit and was only fixed later. */
const CASES = [
  ["motion-gate", "cd89a05", "components/graph/GraphSection.tsx", "Architecture animation ran with reduced motion"],
  ["first-words-visible", "3d8085b", "app/globals.css", "Tagline invisible for 5.9 s on slow phones"],
  ["own-styles", "5e215b6", "components/demos/CustomerPhone.tsx", "Phone jumped out of its place"],
  ["same-markup", "386a0bc", "app/blog/[slug]/page.tsx", "Dates written differently on each page"],
  ["type-scale", "386a0bc", "components/demos/demos.css", "28 different text styles"],
  ["corner-scale", "386a0bc", "components/demos/demos.css", "Too many corners"],
  ["gentle-video", "64cc694", "components/stageshow/ProjectScene.tsx", "Videos started on weak phones"],
  ["house-words", "5df54c2", "content/projects/ai-video-studio.md", "A wrong story about the laptop"],
  ["house-words", "cd89a05", "components/sections/About.tsx", "\"Click a node\" on phones"],
  ["house-words", "d57f059", "components/sections/Contact.tsx", "\"Open to backend roles\""],
  ["section-links", "1358a62", "components/layout/Navbar.tsx", "Menu dead on project pages"],
  ["keys-reach-it", "a4d2b25", "components/demos/Compile.tsx", "y and n keys did nothing", "before", "today"],
  ["engine-in-view", "d83a3b9", "components/journey/Guide.tsx", "The trip ran inside its component"],
  ["engine-in-view", "d83a3b9", "components/harbour/SkillHarbour.tsx", "So did the harbour"],
  ["declarative-dom", "d83a3b9", "components/journey/Guide.tsx", "Trip marked on the page by hand"],
  ["scene-cleanup", "d83a3b9", "components/harbour/harbour.ts", "Textures and shadows never given back"],
  ["shared-colour", "d83a3b9", "components/journey/ChapterTitle.tsx", "Gold typed by hand"],
  ["scene-keeps-up", "283af3d", "components/sections/Hero.tsx", "The first words stayed on top of the career map", "added", "today"],
  ["image-size", "5e215b6", "components/play/Highlights.tsx", "Logos without a size", "added", "today"],
];

/** [rule, file name, how many problems, wrong, right] */
const SMALL = [
  ["shared-colour", "check.css", 4, ".a { color: #ffd79a; } .b { color: #ffd89b; } .c { color: rgb(255 215 154 / 50%); } .d { color: #ffd79aff; }", ".a { color: var(--gold); } .b { color: rgb(1 200 3 / 50%); }"],
  ["house-words", "check.tsx", 1, "const a = <p>Cimba\n Integrations</p>;", "const a = <p>Integrations. One click and it is done.</p>;"],
  ["corner-scale", "check.css", 3, ".a { border-radius: 0 0 6px 6px; } .b { border-top-left-radius: 14px; } .c { border-radius: 0.6rem; }", ".a { border-radius: 8px 8px 0 0; } .b { border-radius: 50%; } .c { border-radius: 1rem; }"],
  ["type-scale", "check.css", 2, ".a { font-size: 1.1rem; } .b { font-size: 1rem; line-height: 1.75rem; }", ".a { font-size: 1rem; line-height: 1.5rem; } .b { font-size: 0; }"],
  ["cheap-motion", "check.css", 4, ".a { transition: 300ms width; } .b { transition: padding-left 1s ease; } .c { transition: 200ms ease; } @keyframes d { to { left: 4px; } }", ".a { transition: transform 1s cubic-bezier(.2, 1, .3, 1), max-height 1s; } .b { transition: none; } .c { transition: var(--move); } .d { transition: color .2s; } @keyframes e { to { transform: none; } }"],
  ["disable-reason", "check.css", 1, "/* eslint-disable house/type-scale */ .a { color: red; }", "/* eslint-disable-next-line house/type-scale -- it is a logo */ .a { color: red; }"],
  ["disable-reason", "check.tsx", 2, "/* eslint eqeqeq: off */\nconst a = 1;\n// eslint-disable-next-line -- quick\nconst b = 1;", "// eslint-disable-next-line eqeqeq -- it compares with null\nconst a = 1; // eslint is strict here"],
  ["effect-cleanup", "timer.tsx", 1, "function A() { const t = useRef(0); const go = () => { t.current = setInterval(tick, 9); }; return <b onClick={go} />; }", "function A() { const t = useRef(0); useEffect(() => () => clearInterval(t.current), []); const go = () => { clearInterval(t.current); t.current = setInterval(tick, 9); }; return <b onClick={go} />; }"],
  ["effect-cleanup", "listener.tsx", 1, "function A() { useEffect(() => { const seen = new IntersectionObserver(f); addEventListener('resize', f); return () => seen.disconnect(); }, []); }", "function A() { const stop = useCallback(() => removeEventListener('resize', f), []); useEffect(() => { addEventListener('resize', f); return stop; }, [stop]); useEffect(() => { addEventListener('load', f, { once: true }); }, []); }"],
  ["effect-cleanup", "inline.tsx", 1, "function A() { useEffect(() => { window.addEventListener('resize', () => f()); return () => window.removeEventListener('resize', () => f()); }, []); }", "function A() { useEffect(() => { const list = [1, 2].map((n) => setTimeout(f, n)); return () => list.forEach(clearTimeout); }, []); useEffect(() => { setTimeout(f); }, []); }"],
  ["effect-cleanup", "instrumentation-client.ts", 1, "export function onRouterTransitionStart() { window.addEventListener('scroll', f); }", "window.addEventListener('error', (e) => f(e));"],
  ["effect-cleanup", "components/x/engine.ts", 2, "export function start() { const later = () => { clearTimeout(t); t = setTimeout(f, 9); }; let t; window.addEventListener('scroll', later); }", "export function start() { const later = () => { clearTimeout(t); t = setTimeout(f, 9); }; let t; window.addEventListener('scroll', later); return () => { clearTimeout(t); window.removeEventListener('scroll', later); }; } const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });"],
  ["engine-in-view", "loop.tsx", 1, "function A() { const go = () => { const tick = () => { requestAnimationFrame(tick); }; tick(); }; }", "function A() { const later = () => { frame ||= requestAnimationFrame(() => { frame = 0; place(); }); }; }"],
  ["declarative-dom", "hooks/useThing.ts", 4, "import { useRef } from 'react'; function useA() { box.current.open = true; box.current.style.color = 'red'; delete box.current.dataset.on; document.getElementsByClassName('a'); }", "import type { RefObject } from 'react'; export function start(el) { el.style.color = 'red'; }"],
  ["declarative-dom", "view.tsx", 2, "function A() { Object.assign(box.current.style, { top: 0 }); el['style'].color = 'red'; }", "function A() { held.current = true; now.current.speed = 2; Object.assign(settings, { top: 0 }); }"],
  ["same-markup", "chance.tsx", 3, "function A() { const [n] = useState(() => Math.random()); const year = new Date().getFullYear(); return list.map((x) => <i key={Date.now()} />); }", "function A() { const [n, setN] = useState(0); useEffect(() => { setN(Math.random()); }, []); return <b onClick={() => setN((all) => [...all, Date.now()])} />; }"],
  ["layers", "components/graph/view.tsx", 1, "'use client'; import { buildOverviewGraph } from '@/lib/graph';", "'use client'; import type { GraphData } from '@/lib/graph-types'; import { shortDate } from '@/lib/date';", "89d70c3"],
  ["layers", "components/x/engine.ts", 2, "import { useState } from 'react'; import Voyage from '@/components/play/Voyage';", "import type { RefObject } from 'react'; import { runScene } from '@/lib/scene';", "d83a3b9"],
  ["motion-gate", "gate.tsx", 3, "import { gsap } from 'gsap'; const q = `(prefers-reduced-motion: ${x})`; ScrollTrigger.create({});", "import { gsap, whenMotionAllowed } from '@/lib/gsap'; whenMotionAllowed(el, () => { gsap.to(el, {}); });"],
  ["scene-keeps-up", "scene.tsx", 2, "function A() { useLayoutEffect(() => whenMotionAllowed(el, () => { gsap.timeline({ scrollTrigger: { scrub: 0.6 } }).to('.a', { y: 1 }); }), []); const b = useCallback((el) => { gsap.to(el, { scrollTrigger: { scrub: true } }); }, []); }", "function A() { useLayoutEffect(() => whenMotionAllowed(el, () => { gsap.to('.a', { y: 1, scrollTrigger: { scrub: 0.6 } }); })); useLayoutEffect(() => whenMotionAllowed(el, () => { gsap.to('.b', { scrollTrigger: { once: true } }); }), []); }"],
  ["gentle-video", "film.tsx", 2, "const a = <video autoPlay={isLight()} preload='none' />; const b = <video src='a.mp4' />;", "const a = <video autoPlay={!isLight()} preload='none' />; const b = <video autoPlay={false} preload='none' />;"],
  ["named-events", "events.tsx", 2, "new CustomEvent(`star-${a}`); el.addEventListener('star-found', f);", "new CustomEvent(STAR_FOUND); el.addEventListener('pointermove', f); document.addEventListener('DOMContentLoaded', f);"],
  ["keep-the-role", "map.tsx", 1, "const a = <button type='button' role='img' onClick={f} />;", "const a = <button type='button' aria-label='Map' onClick={f} />;"],
];

const show = (ref, file) => execFileSync("git", ["show", `${ref}:${file}`], { encoding: "utf8", maxBuffer: 1e8 });
const linter = new Linter();
const count = (name, file, text) => {
  const only = { rules: { [`house/${name}`]: "error" }, linterOptions: { reportUnusedDisableDirectives: "off" } };
  const config = file.endsWith(".css") ? { files: ["**/*.css"], language: "css/css", languageOptions: { tolerant: true }, plugins: { css, house: { rules: cssRules } }, ...only }
    : file.endsWith(".md") ? { files: ["**/*.md"], languageOptions: { parser: plainText }, plugins: { house: { rules } }, ...only }
    : { files: ["**/*.{ts,tsx}"], languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: file.endsWith("x") } } }, plugins: { house: { rules: code } }, ...only };
  const found = linter.verify(text, [config], { filename: `${process.cwd()}/${file}` });
  const broken = found.find((m) => m.fatal || !m.ruleId);
  if (broken) throw new Error(`${name} on ${file}: ${broken.message}`);
  return found.length;
};

let bad = 0;
const tell = (ok, name, from, old, now, what) => { if (!ok) bad++; console.log(`${ok ? "caught" : "MISSED"}  ${name.padEnd(20)} ${from.padEnd(7)}  before ${String(old).padStart(2)}, after ${String(now).padStart(2)}  ${what}`); };
for (const [name, fixed, file, what, when, until] of CASES) {
  const old = count(name, file, show(when === "added" ? fixed : `${fixed}^`, file)), now = count(name, file, until ? readFileSync(file, "utf8") : show(fixed, file));
  tell(old > 0 && now < old, name, fixed, old, now, what);
}
// Every mistake in a wrong example must be caught, and nothing in a right one
for (const [name, file, wanted, wrong, right, from = "copy"] of SMALL) {
  const old = count(name, file, wrong), now = count(name, file, right);
  tell(old === wanted && now === 0, name, from, old, now, file);
}
const proven = new Set([...CASES, ...SMALL].map(([name]) => name));
for (const name of new Set([...Object.keys(code), ...Object.keys(cssRules)])) if (!proven.has(name)) { bad++; console.log(`NO CASE ${name}`); }
process.exit(bad ? 1 : 0);
