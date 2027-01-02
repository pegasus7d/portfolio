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
import { ESLint, Linter } from "eslint";
import nextVitals from "eslint-config-next/core-web-vitals";
import { format, resolveConfig } from "prettier";
import ts from "typescript";
import tseslint from "typescript-eslint";
import { cssRules as houseCssRules, plainText, pluginRules, rules } from "./index.mjs";
import { evenCssRules, evenRules } from "./even.mjs";
import { oneHomeCss, oneHomeRules } from "./one-home.mjs";
import { oneWayRules } from "./one-way.mjs";
import { partRules } from "./parts.mjs";
import { testRules } from "./tests.mjs";

const cssRules = { ...houseCssRules, ...evenCssRules, ...oneHomeCss };
const code = {
  ...rules,
  ...pluginRules(nextVitals.find((c) => c.plugins?.["jsx-a11y"]).plugins["jsx-a11y"]),
  ...partRules,
  ...oneWayRules,
  ...oneHomeRules,
  ...evenRules,
  ...testRules,
};

/** [rule, commit that fixed it, file, what went wrong]. "added" and "today": it came with that commit and was only fixed later. Instead of "today" a commit: the last one that still had the file. */
const CASES = [
  ["motion-gate", "cd89a05", "components/graph/GraphSection.tsx", "Architecture animation ran with reduced motion"],
  ["first-words-visible", "3d8085b", "app/globals.css", "Tagline invisible for 5.9 s on slow phones"],
  ["own-styles", "5e215b6", "components/demos/CustomerPhone.tsx", "Phone jumped out of its place"],
  ["same-markup", "386a0bc", "app/blog/[slug]/page.tsx", "Dates written differently on each page"],
  ["type-scale", "386a0bc", "components/demos/demos.css", "28 different text styles", "before", "today"],
  ["corner-scale", "386a0bc", "components/demos/demos.css", "Too many corners", "before", "today"],
  ["real-variable", "d83a3b9", "components/graph/flow.css", "The gold light of the map went out", "added", "today"],
  ["shared-step", "386a0bc", "components/play/play.css", "Every space and time typed by hand", "before", "today"],
  ["screen-widths", "283af3d", "components/play/showcase.css", "One page changed at eleven widths", "added", "today"],
  ["own-styles", "6b82f21", "components/sections/Hero.tsx", "Looks written in classes of Tailwind", "added", "today"],
  ["own-styles", "6b82f21", "components/projects/ProjectCard.tsx", "So were these", "added", "today"],
  ["own-css-only", "6b82f21", "app/globals.css", "Tailwind beside our own CSS", "added", "today"],
  ["gentle-video", "64cc694", "components/stageshow/ProjectScene.tsx", "Videos started on weak phones"],
  ["house-words", "5df54c2", "content/projects/ai-video-studio.md", "A wrong story about the laptop"],
  ["house-words", "cd89a05", "components/sections/About.tsx", '"Click a node" on phones'],
  ["house-words", "d57f059", "components/sections/Contact.tsx", '"Open to backend roles"'],
  ["house-words", "d80db2b", "content/blog/building-intentflow.md", "Long dashes, as if a machine wrote it"],
  ["section-links", "1358a62", "components/layout/Navbar.tsx", "Menu dead on project pages"],
  ["keys-reach-it", "a4d2b25", "components/demos/Compile.tsx", "y and n keys did nothing", "before", "79f1197"],
  ["engine-in-view", "d83a3b9", "components/journey/Guide.tsx", "The trip ran inside its component"],
  ["engine-in-view", "d83a3b9", "components/harbour/SkillHarbour.tsx", "So did the harbour"],
  ["declarative-dom", "d83a3b9", "components/journey/Guide.tsx", "Trip marked on the page by hand"],
  ["shared-effect", "c450df9", "components/play/Story.tsx", "Its own observer and timer"],
  ["shared-effect", "c450df9", "components/stageshow/PostScene.tsx", "Its own copy of measuring the width"],
  ["shared-effect", "c450df9", "components/layout/PageBar.tsx", "Its own scroll listener"],
  ["scene-cleanup", "d83a3b9", "components/harbour/harbour.ts", "Textures and shadows never given back"],
  ["shared-colour", "d83a3b9", "components/journey/ChapterTitle.tsx", "Gold typed by hand"],
  ["shared-effect", "ded30c0", "components/graph/SystemFlow.tsx", "A timer kept and stopped by hand", "added", "today"],
  ["shared-effect", "ded30c0", "components/play/Voyage.tsx", "Another one", "added", "today"],
  ["shared-effect", "ded30c0", "hooks/useTurn.ts", "And one in a hook", "added", "today"],
  // even.mjs
  ["busy-button", "ded30c0", "components/demos/ClaudeSkills.tsx", "The keyboard fell off the button", "added", "today"],
  ["busy-button", "ded30c0", "components/demos/Compile.tsx", "So it did here", "added", "79f1197"],
  ["busy-button", "ded30c0", "components/demos/Judge.tsx", "And here", "added", "79f1197"],
  ["one-fold", "ded30c0", "components/play/Voyage.tsx", "A bare fold with a look of its own", "added", "today"],
  ["one-fold", "ded30c0", "components/harbour/SkillHarbour.tsx", "The golden fold, built by hand", "added", "today"],
  [
    "scene-keeps-up",
    "283af3d",
    "components/sections/Hero.tsx",
    "The first words stayed on top of the career map",
    "added",
    "today",
  ],
  ["image-size", "5e215b6", "components/play/Highlights.tsx", "Logos without a size", "added", "today"],
  [
    "import-order",
    "ca9c437",
    "components/harbour/SkillHarbour.tsx",
    "Imports in any order, and one with ../",
    "added",
    "today",
  ],
  [
    "engine-is-given",
    "ca9c437",
    "components/lighthouse/lantern.ts",
    "Moved a button it had looked up in the document",
    "added",
    "today",
  ],
  ["test-waits", "25eb820", "tests/e2e/pages.e2e.ts", "Waited for a quiet network", "added", "today"],
  ["test-steps", "25eb820", "tests/e2e/pages.e2e.ts", "Its own way to scroll", "added", "today"],
  ["test-finds", "25eb820", "tests/e2e/hero.e2e.ts", "Found a button by its class", "added", "today"],
  [
    "test-checks",
    "25eb820",
    "tests/e2e/resume.e2e.ts",
    "A test whose helper did not say that it checks",
    "added",
    "today",
  ],
  ["read-before-write", "eb3645b", "components/harbour/pier.ts", "The harbour laid out the page for every ship"],
  [
    "read-before-write",
    "eb3645b",
    "components/lighthouse/lantern.ts",
    "The opening laid out the page several times a frame",
  ],
  [
    "test-no-way-out",
    "25eb820",
    "tests/logic/harbour.test.ts",
    "Stepped over checks without saying why",
    "added",
    "today",
  ],
  ["one-choice-row", "8ccb9ac", "components/play/Proof.tsx", "Its own Before and After buttons", "added", "today"],
  ["one-picture-part", "8ccb9ac", "components/play/Voyage.tsx", "Three pictures, three exceptions", "added", "today"],
  [
    "client-needs-browser",
    "8ccb9ac",
    "components/demos/CustomerPhone.tsx",
    "Sent to the browser for nothing",
    "added",
    "79f1197",
  ],
  ["one-motion-library", "8ccb9ac", "components/layout/Navbar.tsx", "A second library, for the menu", "added", "today"],
  [
    "one-motion-library",
    "8ccb9ac",
    "components/projects/ProjectCard.tsx",
    "And for a card that leans",
    "added",
    "today",
  ],
  ["one-scroller", "8ccb9ac", "components/journey/Guide.tsx", "Back to the start, in its own words", "added", "today"],
  ["one-scroller", "8ccb9ac", "components/demos/player.ts", "A demo that moved the page", "added", "today"],
  ["one-choice-row", "8ccb9ac", "components/harbour/SkillHarbour.tsx", "Its own row of roles", "added", "today"],
  [
    "whole-selector",
    "5f7eaab",
    "components/harbour/harbour.css",
    "A selector left behind before a comment",
    "added",
    "today",
  ],
  // One home for each value: eslint-rules/one-home.mjs
  ["one-address", "ded30c0", "components/layout/Footer.tsx", "My addresses, typed a second time", "added", "today"],
  ["one-address", "ded30c0", "components/sections/Contact.tsx", "And a third time", "added", "today"],
  ["one-address", "ded30c0", "lib/jsonld.ts", "And for search engines", "added", "today"],
  ["one-fact", "9f006ad", "content/projects/integrations.md", "15 apps here, 28 on the home page", "added", "today"],
  ["one-rhythm", "597d98d", "components/projects/diagram.css", "One step, typed three times", "added", "today"],
  ["one-rhythm", "597d98d", "components/play/voyage.css", "A sign that sways, twice", "added", "today"],
  ["one-rhythm", "597d98d", "components/graph/flow.css", "90, 180, 270 and 360, worked out by hand", "added", "today"],
  ["named-screen", "7bdb496", "components/story/FilmStory.tsx", "Its own idea of a phone", "added", "today"],
  ["named-screen", "7bdb496", "components/world/scene.css", "Nine screens that had no name", "added", "today"],
  ["one-paint", "b35f1ea", "components/lighthouse/world/island.ts", "The paint of the tower", "added", "today"],
  ["one-paint", "b35f1ea", "components/lighthouse/world/life.ts", "The same paint on the boat", "added", "today"],
  ["one-paint", "b35f1ea", "components/harbour/ship.ts", "One mast, three colours to change", "added", "today"],
  ["one-paint", "b35f1ea", "app/opengraph-image.tsx", "The words of the page, copied", "added", "today"],
  ["one-address", "ded30c0", "app/layout.tsx", "My name, five times", "added", "today"],
  ["one-fact", "ded30c0", "lib/jobs.ts", "Fourteen numbers in the work history", "added", "today"],
  ["one-fact", "d9e3139", "components/sections/Hero.tsx", "And two on the first screen", "added", "today"],
  ["one-name", "ded30c0", "app/globals.css", "Fonts that were never used", "added", "today"],
  ["important-reason", "fd8917a", "components/stageshow/posts.css", "Three that did nothing", "added", "today"],
  [
    "important-reason",
    "961456f",
    "components/harbour/harbour.css",
    "It beat what its own engine wrote",
    "added",
    "today",
  ],
  ["important-reason", "961456f", "components/play/voyage.css", "It stopped everything to stop four", "added", "today"],
  ["important-reason", "b4d4dee", "app/calm.css", "The last seven", "added", "today"],
  ["one-button", "7b1a2c1", "components/journey/Guide.tsx", "Three of fourteen looks", "added", "today"],
  ["one-button", "7b1a2c1", "components/play/Voyage.tsx", "One of five looks for play and pause", "added", "today"],
  ["named-layer", "4574af0", "components/sections/contact.css", "10 and 1 for the same thing", "added", "today"],
  ["named-layer", "4574af0", "components/resume/resume.css", "1 and 2, without a word why", "added", "today"],
  ["one-press", "5fe6c5d", "app/globals.css", "0.97 and 0.96, and no colour", "added", "today"],
  ["one-press", "5fe6c5d", "components/journey/guide.css", "The bar moved with less motion too", "added", "today"],
  ["lit-button", "7b1a2c1", "components/ui/choices.css", "Chosen tabs shone like the main button", "added", "today"],
  ["lit-button", "7b1a2c1", "components/harbour/harbour.css", "So did two things in the harbour", "added", "today"],
  ["word-colour", "0e31319", "components/sections/contact.css", "Five whites in one part", "added", "today"],
  ["word-colour", "0e31319", "components/layout/menu.css", "Three more in the menu", "added", "today"],
  ["link-words", "0e31319", "components/play/Playground.tsx", "How I built this", "added", "today"],
  ["link-words", "0e31319", "components/graph/SystemFlow.tsx", "How I built it", "added", "today"],
  [
    "link-words",
    "0e31319",
    "components/projects/ProjectCard.tsx",
    "Read case study, which nobody ever saw",
    "added",
    "today",
  ],
  ["in-layer", "b4d4dee", "components/play/race.css", "Every style of ours, until the layer", "added", "today"],
  ["one-name", "fd8917a", "components/resume/chest.css", "The size of the chest, typed three times", "added", "today"],
];

/** [rule, file name, how many problems, wrong, right] */
const SMALL = [
  // One home for each value: eslint-rules/one-home.mjs
  [
    "important-reason",
    "components/x/part.css",
    2,
    "/* important: for less motion, over every state above */\n.a { color: red !important; } @media (prefers-reduced-motion: reduce) { .b { transition: none !important; } }",
    ".a { color: red; } @media (prefers-reduced-motion: reduce) { .b { display: none; } }",
  ],
  [
    "important-reason",
    "app/calm.css",
    1,
    "/* important: even here, with a reason */\n@media (prefers-reduced-motion: reduce) { .b { transition: none !important; } }",
    "@media (prefers-reduced-motion: reduce) { .b { transition: none; } }",
  ],
  [
    "in-layer",
    "components/x/part.css",
    4,
    ".a { top: 0; } @media (width > 1px) { .b { top: 0; } } @keyframes c { to { top: 0; } } @layer part { .d { top: 0; } } @layer parts { .e { top: 0; } }",
    "/* A part */ @layer base, stageshow, parts; @layer parts { .a { top: 0; } @media (width > 1px) { .b { top: 0; } } } @layer base { b { top: 0; } }",
  ],
  [
    "in-layer",
    "app/calm.css",
    1,
    "@layer parts { .a { transition: none; } } .b { transition: none; }",
    ".a { transition: none; } @media (forced-colors: active) { .b { top: 0; } }",
  ],
  [
    "one-name",
    "check.css",
    4,
    ".d { color: var(--gold, red); } :root { --sea: #0a1830; --deep: #0a1830; } .a { --own: 1px; color: red; --own: 2px; } .b { width: var(--w, 120px); } .c { height: calc(var(--w, 120px) * 2); }",
    ":root { --sea: #0a1830; --deep: var(--sea); } .a { --own: 1px; } .a i { --own: 2px; } .b { width: var(--w, 120px); opacity: var(--o, 0); } .c { opacity: var(--o, 0); }",
  ],
  [
    "one-paint",
    "check.tsx",
    4,
    "const a = [0xffd79a, '#FFD79A', 0xd8cfbf, 0x8d6a42, 0x8d6a42];",
    "const MAST = 0x8d6a42; const a = [COAT.cream, MAST, 0x24405e, 0xffffff, 0xffffff, '#fff', '#123456', 0x6d2b79f5];",
  ],
  [
    "named-screen",
    "check.css",
    3,
    "@media (min-width: 768px) and (max-height: 500px) { .a { color: red; } } .b { @media (max-height: 699px) { color: red; } } @media (hover: hover) and (min-width: 900px) { .c { color: red; } }",
    "@media (min-width: 768px) and (max-height: 499px) { .a { color: red; } } @media (max-width: 767px), (min-height: 500px) { .b { color: red; } } @media (hover: hover) and (min-width: 1024px) { .c { color: red; } } @media print { .d { color: red; } }\n/* by hand: an upright tablet */\n@media (min-width: 768px) and (orientation: portrait) { .e { color: red; } }",
  ],
  [
    "named-screen",
    "check.tsx",
    2,
    "matchMedia('(max-width: 767px)'); const q = `(min-height: ${h}px) and (min-width: 768px)`;",
    "matchMedia(SCREENS.phone); matchMedia('(pointer: coarse)'); const a = <Image sizes='(max-width: 767px) 100vw, 50vw' />;",
  ],
  [
    "one-rhythm",
    "check.css",
    4,
    ".a-b { transition-delay: 260ms; } .a-c { transition-delay: calc(var(--i) * .26s); } .a-d { animation: x 2s infinite; } .a-e > i { animation: y 2000ms; } .r i:nth-child(2) { transition-delay: 90ms; } .r i:nth-child(3) { animation-delay: 180ms; }",
    ".a-b { --step: 260ms; transition-delay: var(--step); } .a-c { transition-delay: calc(var(--i) * var(--step)); } .b-d { animation: x 2s infinite; } .c-e > i { animation: y 2s, z 2s; } .d { transition-duration: .01ms; } .d i { transition-duration: .01ms; } .r i:nth-child(2) { transition-delay: calc(var(--step) * 2); }",
  ],
  [
    "one-fact",
    "check.md",
    6,
    '27 built-in integrations, and 719 commits for 11 enterprise customers\n\n- { label: "Finding a user", before: 200, after: 55, from: "210 ms", to: "50 ms" }\n\nIdle 30% less, builds take 10 minutes instead of 32',
    '28 built-in integrations, 2 connections\n\n- { label: "Time", before: 100, after: 65, from: "100%", to: "65%" }\n\nIt went from 9 to 5 ms',
  ],
  [
    "one-fact",
    "components/check.tsx",
    3,
    "const a = ['28 integrations', `for 10 customers`]; const b = <p>104 tests</p>;",
    "const a = [`${FACTS.integrations} integrations`, '28 moved', '12 customers', '28 px'];",
  ],
  [
    "one-address",
    "check.tsx",
    4,
    "const a = <a href='mailto:debayan.iitkgp@gmail.com'>debayan.iitkgp@gmail.com</a>; const b = `see ${c} github.com/pegasus7d`; const d = 'https://linkedin.com/in/debayan-biswas/';",
    "const a = <a href={`mailto:${EMAIL}`}>{EMAIL}</a>; const b = 'https://github.com/pegasus7d/IntentFlow'; const c = 'https://github.com/pegasus7dx';",
  ],
  [
    "whole-selector",
    "check.css",
    4,
    ".a /* b */\n.b { color: red; } .c, /* d */ .d { color: red; } .e /* why */ { color: red; } .f { &:hover /* why */ { color: red; } }",
    "/* why */\n.a { /* why */ color: red; } /* why */ .b { &:hover { color: red; } /* why */ }",
  ],
  [
    "shared-colour",
    "check.css",
    7,
    ".own { --own: rgb(1 200 3 / 50%); } .a { color: #ffd79a; } .b { color: #ffd89b; } .c { color: rgb(255 215 154 / 50%); } .d { color: #ffd79aff; } .e { color: white; } .f { color: rgb(1 200 3 / 50%); }",
    ".a { color: var(--gold); mask-image: linear-gradient(#000, transparent); }\n/* The colour of their company */\n.own { --own: rgb(1 200 3 / 50%); }\n/* by hand: the paint of a boat */\n.b { fill: rgb(1 200 3 / 50%); }",
  ],
  [
    "shared-colour",
    "check.tsx",
    2,
    "const a = <i style={{ color: '#ffd79a' }} />; const b = <path fill='#c9503f' />;",
    "const a = <i style={{ color: 'var(--gold)' }} />;\n// by hand: the paint of a boat\nconst b = <path fill='#c9503f' />;",
  ],
  [
    "house-words",
    "check.tsx",
    1,
    "const a = <p>Cimba\n Integrations</p>;",
    "const a = <p>Integrations. One click and it is done.</p>;",
  ],
  [
    "corner-scale",
    "check.css",
    6,
    ".a { border-radius: 0 0 6px 6px; } .b { border-top-left-radius: 14px; } .c { border-radius: 0.6rem; } .d { border-radius: 8px; } .e { border-radius: 1.5rem; }",
    ".a { border-radius: var(--radius-small) var(--radius-small) 0 0; } .b { border-radius: 50%; } .c { border-radius: inherit; }",
  ],
  [
    "type-scale",
    "check.css",
    8,
    ".a { font-size: 1.1rem; } .b { font-size: 1rem; line-height: 1.75rem; } .c { font-size: var(--text-sm); line-height: var(--text-xl--line-height); } .d { font-size: var(--text-sm); } .e { font-weight: 600; } .f { font-weight: 500; } .g { line-height: 24px; }",
    ".a { font-size: var(--text-sm); line-height: var(--text-sm--line-height); font-weight: var(--font-weight-bold); } .b { font-size: 0; } .d { line-height: var(--text-sm--line-height); }",
  ],
  [
    "shared-step",
    "check.css",
    13,
    ".a { padding: 16px 1.5rem; margin-top: 18px; gap: max(8px, 2vw); } .b { transition: color 200ms ease, transform .3s cubic-bezier(.23, 1, .32, 1); } .c { animation: x 260ms; } .d { z-index: 40; } .e { z-index: 41; } .f { box-shadow: inset 0 0 0 1px var(--fill), 0 1px 2px red; } .g { box-shadow: inset 0 1px 0 var(--fill), inset 0 0 0 1px var(--fill); } .h { transition-duration: 700ms; }",
    ".a { padding: var(--spacing-4) 1px 0 5%; margin: 0 auto -9px; width: 16px; top: 24px; } .b { transition: color var(--time-fast) ease 80ms; } .c { animation: x 900ms linear infinite, y 1.3s ease; } .d { z-index: 2; } .e { box-shadow: var(--shadow-edge), 0 1px 2px red; } .f { transition: none; animation-duration: .01ms; }\n/* by hand: the room around a logo */\n.g { padding: 9px; }",
  ],
  [
    "shared-step",
    "check.tsx",
    4,
    "const a = <i style={{ padding: 16, borderRadius: '8px', zIndex: 40, fontSize: 13 }} />;",
    "const a = <i style={{ padding: 0, width: 16, borderRadius: radius, zIndex: 2 }} />;",
  ],
  [
    "real-variable",
    "check.css",
    4,
    ".a { color: var(--glod); } .b { --gold: var(--gold); } .c { --nobody: 1; } .d { color: var(--no-such-thing, red); }",
    ".a { color: var(--gold); --own: 1; opacity: var(--own); } .b { opacity: var(--stop-9-seen); }",
  ],
  [
    "real-variable",
    "check.tsx",
    2,
    "const a = <i style={{ color: 'var(--glod)', '--nobody': 1 }} />;",
    "const a = <i style={{ color: 'var(--gold)', '--at': 1, '--shown': `var(--stop-${i})` }} />;",
  ],
  [
    "screen-widths",
    "check.css",
    4,
    "@media (min-width: 900px) { .a { color: red; } } @media (max-width: 768px) { .a { color: red; } } @media (min-width: 767px) and (max-width: 687px) { .a { color: red; } }",
    "@media (min-width: 768px) { .a { color: red; } } @media (max-width: 767px) and (hover: hover) { .a { color: red; } } @media (max-width: 359px) { .a { max-width: 900px; } }",
  ],
  ["screen-widths", "check.tsx", 1, "matchMedia('(max-width: 687px)');", "matchMedia('(max-width: 767px)');"],
  [
    "cheap-motion",
    "check.css",
    4,
    ".a { transition: 300ms width; } .b { transition: padding-left 1s ease; } .c { transition: 200ms ease; } @keyframes d { to { left: 4px; } }",
    ".a { transition: transform 1s cubic-bezier(.2, 1, .3, 1), max-height 1s; } .b { transition: none; } .c { transition: var(--move); } .d { transition: color .2s; } @keyframes e { to { transform: none; } }",
  ],
  [
    "disable-reason",
    "check.css",
    1,
    "/* eslint-disable house/type-scale */ .a { color: red; }",
    "/* eslint-disable-next-line house/type-scale -- it is a logo */ .a { color: red; }",
  ],
  [
    "disable-reason",
    "check.tsx",
    2,
    "/* eslint eqeqeq: off */\nconst a = 1;\n// eslint-disable-next-line -- quick\nconst b = 1;",
    "// eslint-disable-next-line eqeqeq -- it compares with null\nconst a = 1; // eslint is strict here",
  ],
  [
    "shared-step",
    "pull.css",
    3,
    ".a { width: 40px; margin-left: -8px; } .b { padding: 0.15em; } .c { margin: 0 -16px; }",
    ".a { width: 16px; margin-left: -8px; } .b { margin: calc(var(--spacing-2) * -1); } .s::-webkit-slider-thumb { height: 24px; margin-top: -8px; }\n/* by hand: it follows the words around it */\n.c { padding: 0.15em; }",
  ],
  [
    "type-scale",
    "em.css",
    1,
    ".a { font-size: 0.875em; }",
    "/* by hand: it follows the words around it */\n.a { font-size: 0.875em; }",
  ],
  [
    "effect-cleanup",
    "timer.tsx",
    1,
    "function A() { const t = useRef(0); const go = () => { t.current = setInterval(tick, 9); }; return <b onClick={go} />; }",
    "function A() { const t = useRef(0); useEffect(() => () => clearInterval(t.current), []); const go = () => { clearInterval(t.current); t.current = setInterval(tick, 9); }; return <b onClick={go} />; }",
  ],
  [
    "effect-cleanup",
    "listener.tsx",
    1,
    "function A() { useEffect(() => { const seen = new IntersectionObserver(f); addEventListener('resize', f); return () => seen.disconnect(); }, []); }",
    "function A() { const stop = useCallback(() => removeEventListener('resize', f), []); useEffect(() => { addEventListener('resize', f); return stop; }, [stop]); useEffect(() => { addEventListener('load', f, { once: true }); }, []); }",
  ],
  [
    "effect-cleanup",
    "shared.tsx",
    2,
    "function A() { const timer = useTimer(); useEffect(() => { if (on) timer.start(9, f); }, [on, timer]); useWhileInView(box, () => { const next = () => timer.once(9, next); next(); }); }",
    "function A() { const timer = useTimer(); useEffect(() => { timer.start(9, f); return timer.stop; }, [timer]); useWhileInView(box, () => { const next = () => timer.once(9, next); next(); return () => { timer.stop(); g(); }; }); const go = () => timer.once(9, f); useEffect(() => { engine.start(9); }, [engine]); }",
  ],
  [
    "shared-effect",
    "hooks/useThing.ts",
    2,
    "export function useThing() { useEffect(() => { const t = setTimeout(f, 9), u = setInterval(f, 9); return () => { clearTimeout(t); clearInterval(u); }; }, []); }",
    "export function useThing() { useEffect(() => { const seen = new IntersectionObserver(f); addEventListener('scroll', f); return () => { seen.disconnect(); removeEventListener('scroll', f); }; }, []); }",
  ],
  [
    "effect-cleanup",
    "inline.tsx",
    1,
    "function A() { useEffect(() => { window.addEventListener('resize', () => f()); return () => window.removeEventListener('resize', () => f()); }, []); }",
    "function A() { useEffect(() => { const list = [1, 2].map((n) => setTimeout(f, n)); return () => list.forEach(clearTimeout); }, []); useEffect(() => { setTimeout(f); }, []); }",
  ],
  [
    "effect-cleanup",
    "instrumentation-client.ts",
    1,
    "export function onRouterTransitionStart() { window.addEventListener('scroll', f); }",
    "window.addEventListener('error', (e) => f(e));",
  ],
  [
    "effect-cleanup",
    "components/x/engine.ts",
    2,
    "export function start() { const later = () => { clearTimeout(t); t = setTimeout(f, 9); }; let t; window.addEventListener('scroll', later); }",
    "export function start() { const later = () => { clearTimeout(t); t = setTimeout(f, 9); }; let t; window.addEventListener('scroll', later); return () => { clearTimeout(t); window.removeEventListener('scroll', later); }; } const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });",
  ],
  [
    "engine-in-view",
    "loop.tsx",
    1,
    "function A() { const go = () => { const tick = () => { requestAnimationFrame(tick); }; tick(); }; }",
    "function A() { const later = () => { frame ||= requestAnimationFrame(() => { frame = 0; place(); }); }; }",
  ],
  [
    "shared-effect",
    "components/x/copy.tsx",
    7,
    "function A() { useEffect(() => { const a = new IntersectionObserver(f), b = new window.ResizeObserver(f); const t = window.setInterval(f, 9); addEventListener('scroll', f); window.addEventListener('resize', f, { passive: true }); return stop; }, []); const go = () => { setInterval(f, 9); setTimeout(f, 9); }; }",
    "function A() { const timer = useTimer(); useScroll(f); useEffect(() => { timer.once(9, f); addEventListener('keydown', f); return () => { timer.stop(); removeEventListener('keydown', f); removeEventListener('scroll', f); }; }, []); }",
  ],
  [
    "shared-effect",
    "components/x/engine.ts",
    0,
    "",
    "export function start(f) { const seen = new ResizeObserver(f), t = setInterval(f, 9); return () => { seen.disconnect(); clearInterval(t); }; }",
  ],
  [
    "effect-says-when",
    "always.tsx",
    3,
    "function A() { useEffect(() => { f(); }); React.useLayoutEffect(f); useInsertionEffect(() => f()); }",
    "function A() { useEffect(() => { f(); }, []); useLayoutEffect(f, [a]); const g = useEffectEvent(() => f()); useWhileInView(a, f); }",
  ],
  [
    "declarative-dom",
    "hooks/useThing.ts",
    4,
    "import { useRef } from 'react'; function useA() { box.current.open = true; box.current.style.color = 'red'; delete box.current.dataset.on; document.getElementsByClassName('a'); }",
    "import type { RefObject } from 'react'; export function start(el) { el.style.color = 'red'; }",
  ],
  [
    "declarative-dom",
    "view.tsx",
    2,
    "function A() { Object.assign(box.current.style, { top: 0 }); el['style'].color = 'red'; }",
    "function A() { held.current = true; now.current.speed = 2; Object.assign(settings, { top: 0 }); }",
  ],
  [
    "same-markup",
    "chance.tsx",
    3,
    "function A() { const [n] = useState(() => Math.random()); const year = new Date().getFullYear(); return list.map((x) => <i key={Date.now()} />); }",
    "function A() { const [n, setN] = useState(0); useEffect(() => { setN(Math.random()); }, []); return <b onClick={() => setN((all) => [...all, Date.now()])} />; }",
  ],
  [
    "layers",
    "components/graph/view.tsx",
    1,
    "'use client'; import { getAllProjects } from '@/lib/content';",
    "'use client'; import type { ProjectMeta } from '@/lib/types'; import { shortDate } from '@/lib/date';",
    "89d70c3",
  ],
  [
    "layers",
    "components/x/engine.ts",
    2,
    "import { useState } from 'react'; import Voyage from '@/components/play/Voyage';",
    "import type { RefObject } from 'react'; import { runScene } from '@/lib/scene';",
    "d83a3b9",
  ],
  [
    "motion-gate",
    "gate.tsx",
    3,
    "import { gsap } from 'gsap'; const q = `(prefers-reduced-motion: ${x})`; ScrollTrigger.create({});",
    "import { gsap, whenMotionAllowed } from '@/lib/gsap'; whenMotionAllowed(el, () => { gsap.to(el, {}); });",
  ],
  [
    "scene-keeps-up",
    "scene.tsx",
    2,
    "function A() { useLayoutEffect(() => whenMotionAllowed(el, () => { gsap.timeline({ scrollTrigger: { scrub: 0.6 } }).to('.a', { y: 1 }); }), []); const b = useCallback((el) => { gsap.to(el, { scrollTrigger: { scrub: true } }); }, []); }",
    "function A() { useLayoutEffect(() => whenMotionAllowed(el, () => { gsap.to('.a', { y: 1, scrollTrigger: { scrub: 0.6 } }); })); useLayoutEffect(() => whenMotionAllowed(el, () => { gsap.to('.b', { scrollTrigger: { once: true } }); }), []); }",
  ],
  [
    "gentle-video",
    "film.tsx",
    2,
    "const a = <video autoPlay={isLight()} preload='none' />; const b = <video src='a.mp4' />;",
    "const a = <video autoPlay={!isLight()} preload='none' />; const b = <video autoPlay={false} preload='none' />;",
  ],
  [
    "named-events",
    "events.tsx",
    2,
    "new CustomEvent(`star-${a}`); el.addEventListener('star-found', f);",
    "new CustomEvent(STAR_FOUND); el.addEventListener('pointermove', f); document.addEventListener('DOMContentLoaded', f);",
  ],
  [
    "keep-the-role",
    "map.tsx",
    1,
    "const a = <button type='button' role='img' onClick={f} />;",
    "const a = <button type='button' aria-label='Map' onClick={f} />;",
  ],
  [
    "test-checks",
    "tests/e2e/a.e2e.ts",
    4,
    'const openMenu = async (page) => { await page.click("a"); await expect(page).toHaveURL("/"); }; const menuIsOpen = async (page) => { await page.click("a"); };\ntest("the menu opens for everyone", async ({ page }) => { await page.goto("/"); });test("the menu opens for everyone", async ({ page }) => { await openMenu(page); });test("the menu opens for everyone", async ({ page }) => { await menuIsOpen(page); });test("the menu opens for everyone", async ({ page }) => { await page.evaluate(() => { expect(1); }); });',
    'const menuIsOpen = async (page) => { await expect(page.getByRole("dialog")).toBeVisible(); }; const goneUntil = () => { throw new Error("no"); };\ntest("the menu opens for everyone", async ({ page }) => { await expect(page.getByRole("dialog")).toBeVisible(); });test("the menu opens for everyone", async ({ page }) => { await menuIsOpen(page); });test("the menu opens for everyone", async ({ page }) => { await landsOn(page, "about"); });test("the menu opens for everyone", async ({ page }) => { goneUntil(); });test.describe("a", () => { test.use({ a: 1 }); });',
  ],
  [
    "test-waits",
    "tests/e2e/a.e2e.ts",
    5,
    'test("the menu opens for everyone", async ({ page }) => { await page.waitForTimeout(300); await new Promise((done) => setTimeout(done, 300)); await page.waitForLoadState("networkidle"); expect(await page.getByRole("dialog").isVisible()).toBe(true); expect(await page.locator("p").count()).toBe(2); });',
    'test("the menu opens for everyone", async ({ page }) => { await expect(page.getByRole("dialog")).toBeVisible(); test.setTimeout(60_000); await expect(page.locator("p")).toHaveCount(2); expect(await page.evaluate(() => scrollY)).toBe(0); });',
  ],
  [
    "test-runs",
    "tests/logic/a.test.ts",
    5,
    'test.only("a b c", f); test.describe.only("a", f); describe.skip("the menu on a phone", f); test.skip("the menu opens for all", f); test.skip(slow, "slow");',
    'test("a b c", f); test.skip(!chip, "This machine has no graphics chip"); test.describe("a", f); list.only();',
  ],
  [
    "test-finds",
    "tests/e2e/a.e2e.ts",
    4,
    'page.locator(".hl-button"); page.locator("#intro [data-intro]"); page.locator(`.vy-${a} svg`); jumpTo(page, ".hb");',
    'page.getByRole("button", { name: "Work highlights" }); page.locator("#about h2"); page.locator("main a[href=\'/\']"); page.locator("img[src$=\'.webp\']");\n// by class: the boat is a drawing without words\npage.locator(".vy-boat"); log(".a");',
  ],
  [
    "test-no-way-out",
    "tests/e2e/a.e2e.ts",
    7,
    'test("the menu opens for everyone", async ({ page }) => { if (await a.isVisible()) { await expect(page.getByRole("dialog")).toBeVisible(); } if (!a) return; for (const x of y) { if (x) continue; expect(x).toBe(1); } a && expect(a).toBe(1); a ? expect(a).toBe(1) : 0; try { await expect(page.getByRole("dialog")).toBeVisible(); } catch { } await a.click().catch(() => {}); });',
    'const near = (a) => { if (!a) return 0; return 1; };\ntest("the menu opens for everyone", async ({ page }) => { if (!a) throw new Error("no menu"); if (a > 1) lost.push(a); await page.evaluate(() => { if (!a) return; }); const b = a ? 1 : 2; try { f(); } catch (e) { throw e; }\n// on purpose: a phone has no menu bar\nif (phone) return;\nawait expect(page.getByRole("dialog")).toBeVisible(); });',
  ],
  [
    "test-names",
    "tests/e2e/a.e2e.ts",
    7,
    'test("should open the menu", f1(() => {})); test("should open the menu", async ({ page }) => { await expect(page.getByRole("dialog")).toBeVisible(); }); test("test the menu now", async ({ page }) => { await expect(page.getByRole("dialog")).toBeVisible(); }); test("the menu works on phones", async ({ page }) => { await expect(page.getByRole("dialog")).toBeVisible(); }); test("landsOn finds the part", async ({ page }) => { await expect(page.getByRole("dialog")).toBeVisible(); }); test("the .hl-button opens a list", async ({ page }) => { await expect(page.getByRole("dialog")).toBeVisible(); }); test("menu", async ({ page }) => { await expect(page.getByRole("dialog")).toBeVisible(); }); test.describe("menu", () => { test("opens", async ({ page }) => { await expect(page.getByRole("dialog")).toBeVisible(); }); });',
    'test.describe("the menu on a phone", () => { test("opens", async ({ page }) => { await expect(page.getByRole("dialog")).toBeVisible(); }); }); test("the menu closes with Escape", async ({ page }) => { await expect(page.getByRole("dialog")).toBeVisible(); }); test.beforeEach(async () => {});',
  ],
  [
    "test-steps",
    "tests/e2e/a.e2e.ts",
    5,
    'import { expect, test } from "@playwright/test"; page.goto("https://debayan.vercel.app/"); part.scrollIntoViewIfNeeded(); page.evaluate(() => window.scrollTo(0, 0));',
    'import { devices, type Page } from "@playwright/test"; import { expect, jumpTo, test } from "./site"; page.goto("/blog"); jumpTo(page, "#about"); page.mouse.wheel(0, 200);',
  ],
  [
    "import-order",
    "app/layout.tsx",
    1,
    'import React from "react"; import { b } from "@/components/b"; import "./layers.css"; import "./reset.css";',
    'import "./layers.css"; import React from "react"; import { b } from "@/components/b"; import "./reset.css";',
  ],
  [
    "import-order",
    "components/play/a.tsx",
    4,
    'import "./a.css"; import { b } from "../demos/b"; import React from "react"; import { c } from "@/components/play/c"; import { d } from "./d"; export * from "../e";',
    'import React from "react";\n// a note about b\nimport { b } from "@/components/demos/b";\nimport { d } from "./d";\nimport "@/components/world/world.css";\nimport "./a.css"; const lazy = () => import("./sub/e");',
  ],
  [
    "layers",
    "app/x/page.tsx",
    3,
    'import { Scene } from "three"; import { runTrip } from "@/components/lighthouse/world/world"; import Scales from "@/components/demos/Scales";',
    'import type { Scene } from "three"; import type { World } from "@/components/lighthouse/world/world"; import Demo from "@/components/demos"; const World = dynamic(() => import("@/components/lighthouse/world/world"));',
  ],
  [
    "read-before-write",
    "components/x/engine.ts",
    4,
    'export function start(all, box) { box.style.width = "4px"; const a = box.offsetWidth; for (const el of all) { const r = el.getBoundingClientRect(); el.style.left = `${r.left}px`; } all.forEach((el) => { el.style.top = `${el.clientHeight}px`; }); } const f = (el) => { el.textContent = "a"; return el.scrollHeight; };',
    'export function start(all, box) { const sizes = all.map((el) => el.offsetWidth); all.forEach((el, i) => { el.style.left = `${sizes[i]}px`; }); box.style.setProperty("--at", 1); return () => { box.style.left = "0"; const later = () => box.offsetWidth; }; }',
  ],
  [
    "steady-keys",
    "keys.tsx",
    3,
    "const a = list.map((x, i) => <li key={i}>{x}</li>); const b = Array.from(names, (x, i) => <li key={`row-${i}`} />); const c = all.filter(Boolean).map((x, n) => <i key={n} />);",
    "const a = Array.from({ length: n }, (_, i) => <i key={i} />); const b = DOTS.map((d, i) => <i key={i} />); const c = [1, 2].map((d, i) => <i key={i} />); const d = list.map((x, i) => <i key={x.id} style={{ order: i }} />); const e = rows.map((r) => <b key={r.id}>{CHART.ports.map((p, i) => <i key={i} />)}</b>);\n// never changes: the words of one sentence\nconst f = words.map((w, i) => <i key={i} />);",
  ],
  [
    "no-zero-shown",
    "zero.tsx",
    3,
    "const a = <p>{list.length && <b />}</p>; const b = <p>{open && set.size && <b />}</p>; const c = () => list.length && <b />;",
    "const a = <p data-n={list.length && 1}>{list.length > 0 && <b />}{!!set.size && <b />}{open && <b>{list.length}</b>}</p>;",
  ],
  [
    "no-zero-shown",
    "typed.tsx",
    3,
    'const count: number = 0; const some = count > 0 ? count : undefined; const a = <p>{count && <b />}{some && <b />}</p>; const b = <p>{count > 1 && count && "x"}</p>;',
    'const count: number = 0; const name: string | undefined = "a"; const a = <p>{count > 0 && <b />}{name && <b />}{Boolean(count) && <b />}</p>;',
  ],
  [
    "engine-is-given",
    "components/x/engine.ts",
    5,
    'const all = document.getElementsByClassName("lit"); document.querySelectorAll<HTMLElement>(".a").forEach(f); const box = document.querySelector<HTMLElement>("[data-a]"); if (box) box.style.color = "red"; document.getElementById("b")?.setAttribute("x", "1"); const c = document.querySelector(".c")!; c.classList.add("on");',
    'export function start(box: HTMLElement) { box.style.color = "red"; box.querySelectorAll("i").forEach(f); const top = document.getElementById("about")?.getBoundingClientRect().top; const bar = document.querySelector(".gu"); return bar?.clientHeight; }\n// on purpose: only after a visitor moved\nconst stage = document.querySelector<HTMLElement>("[data-b]"); if (stage) stage.dataset.on = "";',
  ],
  [
    "one-picture-part",
    "picture.tsx",
    1,
    "const a = <img src='/icons/a.svg' alt='' width={1} height={1} />;",
    "const a = <SmallPicture src='/icons/a.svg' alt='' width={1} height={1} />;",
  ],
  [
    "client-needs-browser",
    "plain.tsx",
    1,
    "'use client'; import { useState } from 'react'; const a = { window: 1, document: b.document }; export const C = () => <p title='onClick'>{a.window}</p>;",
    "'use client'; export const C = () => <p>{window.innerWidth}</p>;",
  ],
  [
    "client-needs-browser",
    "hook.tsx",
    0,
    "",
    "'use client'; export const C = () => { const a = useWidth(); return <p>{a}</p>; };",
  ],
  ["client-needs-browser", "event.tsx", 0, "", "'use client'; export const C = ({ go }) => <button onClick={go} />;"],
  [
    "client-needs-browser",
    "later.tsx",
    0,
    "",
    "'use client'; const Film = dynamic(() => import('./Film'), { ssr: false }); export const C = () => <Film />;",
  ],
  [
    "client-needs-browser",
    "reason.tsx",
    0,
    "",
    "// needs the browser: it hands a function on\n'use client'; export const C = () => <Row draw={draw} />;",
  ],
  ["client-needs-browser", "app/error.tsx", 0, "", "'use client'; export { PageError as default } from './Safe';"],
  [
    "one-motion-library",
    "move.tsx",
    4,
    "import { motion } from 'motion/react'; import anime from 'animejs'; export * from 'framer-motion'; const a = () => import('@react-spring/web');",
    "import { gsap } from '@/lib/gsap'; import { spring } from '@/lib/spring'; import { motionOff } from './motion'; const a = () => import('three');",
  ],
  [
    "one-scroller",
    "components/x/engine.ts",
    6,
    "window.scrollTo(0, 9); scrollBy({ top: 9 }); part?.scrollIntoView(); document.documentElement.scrollTop = 0; document.scrollingElement?.scrollTo({ top: 0 }); window.scroll(0, 0);",
    "scrollPageTo(0); dialog.scrollTo({ top: 0, behavior: 'instant' }); list.scrollLeft = 9; const y = window.scrollY; scroll();",
  ],
  [
    "one-choice-row",
    "row.tsx",
    6,
    "const a = list.map((x, i) => <button key={x} type='button' aria-pressed={i === at} />); const b = <p><button aria-pressed={!on} /><button aria-pressed={on} /></p>; const c = all.map((x) => <button key={x.id} aria-pressed={x.on && ready} />); const d = <i role='tab' />; const e = <button aria-pressed={at === 'now'} />;",
    "const a = <Choices className='a' label='Pick one' names={NAMES} at={at} onPick={setAt} />; const b = <button aria-pressed={on} />; const c = all.map((x) => <button key={x} aria-pressed={!off.includes(x)} />); const d = <button role='switch' aria-checked={on} />;\n// own look: a ship on the water\nconst e = <button aria-pressed={ship === 'a'} />;",
  ],
  // even.mjs
  [
    "own-styles",
    "app/layout.tsx",
    5,
    "const a = <b className='mt-6 flex' />; const b = <b className={on ? 'text-sm' : 'section'} />; const c = <b className={`page ${on} sm:hidden`} />; const d = <b className='paeg' />;",
    "const a = <b className='page whole' />; const b = <b className={at === 'mt-6' ? 'page' : 'section'} />; const c = <b className={`page ${on}`.trim()} />; const d = <b className={`card-${state}`} />; const e = <b data-mark='mt-6' />;",
  ],
  [
    "own-css-only",
    "components/x/part.css",
    5,
    "@import 'tailwindcss'; @theme { --a: 1; } .a { @apply mt-6 flex; } @utility b { top: 0; } @tailwind base;",
    "@import './other.css'; @layer base { .a { top: 0; } } @supports (top: 0) { .a { top: 0; } }",
  ],
  [
    "own-css-only",
    "components/x/part.tsx",
    2,
    "import plugin from 'tailwindcss/plugin'; const a = () => import('@tailwindcss/browser');",
    "import './part.css'; const a = 'Tailwind CSS';",
  ],
  [
    "named-layer",
    "components/x/part.css",
    2,
    ".a { z-index: 3; } .b { z-index: calc(var(--layer-menu) + 1); }",
    ".a { z-index: var(--layer-front); } .b { z-index: auto; }",
  ],
  [
    "one-press",
    "components/x/part.css",
    3,
    ".a:active { background: var(--pressed); transform: scale(0.96); } .b:active { transform: var(--press); } .c button:active { color: red; scale: 0.9; }",
    ".a:active { background: var(--pressed); transform: var(--press); } .b:active { cursor: grabbing; } .c { transform: scale(0.96); } .d:active { color: var(--gold-pressed); }",
  ],
  [
    "lit-button",
    "components/x/part.css",
    3,
    ".a { background: var(--gold); color: var(--gold-ink); } .b { padding: var(--spacing-2); background-color: var(--action); }\n/* a picture: yes */\n.c { background: var(--gold-bright); font-size: var(--text-sm); }",
    ".a { height: 3px; background: var(--gold); } .b { background: var(--chosen); color: var(--text-primary); } .c {\n  color: var(--white);\n  /* a picture: the button of the product in the film */\n  background: var(--action); }",
  ],
  [
    "word-colour",
    "components/x/part.css",
    3,
    ".a { color: color-mix(in srgb, var(--text-primary) 80%, transparent); } .b { color: rgba(255, 255, 255, 0.7); } .c { color: #ccc; }",
    ".a { color: var(--text-soft); fill: #7a5526; } .b { color: color-mix(in oklab, currentcolor 50%, transparent); } @supports (color: color-mix(in srgb, red, red)) { .c { color: var(--gold); } }",
  ],
  ["file-size", "components/x/long.ts", 1, "a();\n".repeat(401), "a();\n".repeat(400)],
  ["file-size", "components/x/long.css", 1, ".a{top:0}\n".repeat(601), "/* long */"],
  ["file-size", "components/lighthouse/world/world.ts", 1, "a();\n".repeat(900), "a();\n".repeat(500)],
  ["file-size", "tests/e2e/long.ts", 0, "", "a();\n".repeat(900)],
  [
    "one-fold",
    "fold.tsx",
    2,
    "const a = <details><summary>More</summary></details>; const b = <details className='fold' open />;",
    "const a = <Fold look='gold' title='More'>{words}</Fold>; const b = <summary />;",
  ],
  [
    "one-button",
    "components/x/part.tsx",
    5,
    "const a = <button type='button' onClick={go} />; const b = <Link href='/' className='btn btn-main' />; const c = <b className={on ? 'btn-line' : 'x'} />;\nconst d = <Button look='own' className='port' />; const e = <Button look='main' href='/'>Try it <span>&rarr;</span></Button>;",
    "const a = <Button look='main' onClick={go} />; const b = <Link href='/' className='subtnote' />;\n// own look: a port on the map\nconst d = <Button look='own' className='port' />;",
  ],
  [
    "one-lamp",
    "components/x/part.tsx",
    2,
    "const a = <p><Button look='main' /><Button look='main' /></p>; const b = () => <><Button look='main' />{on && <Button look='main' href='/' />}</>;",
    "const a = <p><Button look='main' /><Button look='second' /></p>; const b = () => <p>{on ? <Button look='main' /> : <Button look='main' href='/' />}</p>; const c = () => <Button look='main' />;",
  ],
  [
    "link-words",
    "components/x/part.tsx",
    5,
    "const a = <Link href='/blog'>All posts</Link>; const b = <Button look='main' href={`/projects/${slug}`}>{on ? 'Try the demo' : 'Read case study'}</Button>; const c = <Link href='/blog/x'><h3>Title</h3><div><span>Read it</span><span>&rarr;</span></div></Link>; const d = <Link href='/'>\n  Home <i>&rarr;</i></Link>;",
    "const a = <Link href='/blog'>{LEADS.blog} <i>&rarr;</i></Link>; const b = <a href='https://a.b'>Another site</a>; const c = <Link href='/blog/x'><h3>Title</h3><p>What it is good for</p></Link>; const d = <Button look='main' onClick={go}>Send</Button>;\n// own words: the name of this site\nconst e = <Link href='/'>Debayan.dev</Link>;",
  ],
  [
    "busy-button",
    "busy.tsx",
    3,
    "const a = <button type='button' disabled={load > 0} onClick={go} />; const b = <button type='button' aria-disabled={on} onClick={go} />;\n// off for now: yes\nconst c = <Button look='main' disabled />;",
    "const a = <Button look='main' busy={load > 0} onClick={go} />; const b = <button type='button' onClick={go} />; const d = <input disabled />;\nconst c = (\n  <button\n    type='button'\n    // off for now: a ship without a match is not at sea\n    disabled={!place}\n    onClick={go}\n  />\n);",
  ],
];

const show = (ref, file) => execFileSync("git", ["show", `${ref}:${file}`], { encoding: "utf8", maxBuffer: 1e8 });
const linter = new Linter();
/** Some rules ask for the types. This is a program of one small file, so it costs nothing. */
const typed = (file, text) => {
  const options = { jsx: ts.JsxEmit.Preserve, noLib: true, strict: true },
    host = ts.createCompilerHost(options),
    tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  return ts.createProgram([file], options, {
    ...host,
    getSourceFile: (name) => (name === file ? tree : undefined),
    fileExists: (name) => name === file,
  });
};
const count = (name, file, text) => {
  const only = { rules: { [`house/${name}`]: "error" }, linterOptions: { reportUnusedDisableDirectives: "off" } };
  const config = file.endsWith(".css")
    ? {
        files: ["**/*.css"],
        language: "css/css",
        languageOptions: { tolerant: true },
        plugins: { css, house: { rules: cssRules } },
        ...only,
      }
    : file.endsWith(".md")
      ? {
          files: ["**/*.md"],
          languageOptions: { parser: plainText },
          plugins: { house: { rules: { ...rules, ...oneHomeRules } } },
          ...only,
        }
      : {
          files: ["**/*.{ts,tsx}"],
          languageOptions: {
            parser: tseslint.parser,
            parserOptions: {
              ecmaFeatures: { jsx: file.endsWith("x") },
              ...(file === "typed.tsx" ? { programs: [typed(`${process.cwd()}/${file}`, text)] } : {}),
            },
          },
          plugins: { house: { rules: code } },
          ...only,
        };
  const found = linter.verify(text, [config], { filename: `${process.cwd()}/${file}` });
  const broken = found.find((m) => m.fatal || !m.ruleId);
  if (broken) throw new Error(`${name} on ${file}: ${broken.message}`);
  return found.length;
};

const FORM = await resolveConfig("lib/date.ts");
let bad = 0;
const tell = (ok, name, from, old, now, what) => {
  if (!ok) bad++;
  console.log(
    `${ok ? "caught" : "MISSED"}  ${name.padEnd(20)} ${from.padEnd(7)}  before ${String(old).padStart(2)}, after ${String(now).padStart(2)}  ${what}`,
  );
};
for (const [name, fixed, file, what, when, until] of CASES) {
  const old = count(name, file, show(when === "added" ? fixed : `${fixed}^`, file)),
    now = count(name, file, until === "today" ? readFileSync(file, "utf8") : show(until ?? fixed, file));
  tell(old > 0 && now < old, name, fixed, old, now, what);
}
// Every mistake in a wrong example must be caught, and nothing in a right one
for (const [name, file, wanted, wrong, right, from = "copy"] of SMALL) {
  const old = count(name, file, wrong),
    now = count(name, file, right);
  tell(old === wanted && now === 0, name, from, old, now, file);
  // The formatter gives every line another shape, and a rule may not go blind by that
  const [wrongShaped, rightShaped] = await Promise.all(
    [wrong, right].map((text) => format(text, { ...FORM, filepath: file })),
  );
  const shapedOld = count(name, file, wrongShaped),
    shapedNow = count(name, file, rightShaped);
  tell(shapedOld === wanted && shapedNow === 0, name, "shaped", shapedOld, shapedNow, file);
}
const proven = new Set([...CASES, ...SMALL].map(([name]) => name));
for (const name of new Set([...Object.keys(code), ...Object.keys(cssRules)]))
  if (!proven.has(name)) {
    bad++;
    console.log(`NO CASE ${name}`);
  }
// The rules for tests must also be switched on, together with the one that finds a forgotten await
const { rules: on } = await new ESLint().calculateConfigForFile("tests/e2e/pages.e2e.ts");
for (const name of [...Object.keys(testRules).map((n) => `tests/${n}`), "@typescript-eslint/no-floating-promises"])
  if (on[name]?.[0] !== 2) {
    bad++;
    console.log(`OFF     ${name} is not switched on for tests/. See eslint.config.mjs`);
  }

/**
 * Types that cannot lie: [rule or setting of TypeScript, wrong, right]. Checked with the real settings of this project, so a
 * rule that is switched off, or a file that is left out, shows here as well.
 */
const outside = 'const outside: unknown = JSON.parse("{}");';
const TYPES = [
  [
    "no-unsafe-type-assertion",
    `${outside} export const a = outside as { b: string };`,
    `${outside} export const a = typeof outside === "string" ? outside : "";`,
  ],
  ["no-unsafe-type-assertion", "export const a = 1 as unknown as string;", "export const a = String(1);"],
  [
    "no-unnecessary-condition",
    "export const a = (b: { c: string }) => b?.c;",
    "export const a = (b?: { c: string }) => b?.c;",
  ],
  [
    "prefer-nullish-coalescing",
    "export const a = (b?: number) => b || 8;",
    "export const a = (b?: number, on?: boolean) => [b ?? 8, on || undefined];",
  ],
  [
    "prefer-optional-chain",
    'export const a = (b?: { c: string }) => b && b.c === "d";',
    'export const a = (b?: { c: string }) => b?.c === "d";',
  ],
  ["consistent-type-definitions", "export type A = { b: string };", "export interface A { b: string }"],
  ["no-unsafe-member-access", 'export const a: unknown = JSON.parse("{}").b;', outside],
  ["no-unsafe-assignment", 'export const a = JSON.parse("{}");', outside],
  [
    "no-unsafe-argument",
    'export const a = Number.parseInt(JSON.parse("1"));',
    'export const a = Number.parseInt("1");',
  ],
  ["no-unsafe-return", 'export const a = () => JSON.parse("1");', 'export const a = (): unknown => JSON.parse("1");'],
  ["no-unsafe-call", 'JSON.parse("1")();', "String(1);"],
  ["only-throw-error", 'export const a = () => { throw "no"; };', 'export const a = () => { throw new Error("no"); };'],
  [
    "use-unknown-in-catch-callback-variable",
    "void Promise.resolve().catch((e) => { console.error(e); });",
    "void Promise.resolve().catch((e: unknown) => { console.error(e); });",
  ],
  [
    "no-non-null-assertion",
    "export const a = (b?: string) => b!.length;",
    "export const a = (b?: string) => b?.length;",
  ],
  ["ban-ts-comment", "// @ts-nocheck -- a reason\nexport const a = 1;", "export const a = 1;"],
  ["ban-ts-comment", "// @ts-ignore -- a reason\nexport const a = 1;", "export const a = 1;"],
  ["ban-ts-comment", "// @ts-expect-error -- a reason\nexport const a: string = 1;", "export const a = 1;"],
];
const real = new ESLint(),
  OWN = "lib/date.ts",
  KIT = "components/stageshow/kit/ease.ts";
const found = async (name, file, text) =>
  (await real.lintText(text, { filePath: file }))[0].messages.filter((m) => m.ruleId === `@typescript-eslint/${name}`)
    .length;
for (const [name, wrong, right] of TYPES)
  for (const file of name === "ban-ts-comment" ? [OWN, KIT] : [OWN]) {
    const old = await found(name, file, wrong),
      now = await found(name, file, right);
    tell(old > 0 && now === 0, name, "types", old, now, file);
  }
/** The two settings of tsconfig.json that find a missing item, and an option that was given nothing */
const { options } = ts.parseJsonConfigFileContent(
  ts.readConfigFile("tsconfig.json", ts.sys.readFile).config,
  ts.sys,
  process.cwd(),
);
const errors = (text) => {
  const file = `${process.cwd()}/lib/proof.ts`,
    host = ts.createCompilerHost(options),
    tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true),
    get = host.getSourceFile.bind(host);
  return ts
    .createProgram(
      [file],
      { ...options, incremental: false, types: [] },
      { ...host, getSourceFile: (name, ...rest) => (name === file ? tree : get(name, ...rest)) },
    )
    .getSemanticDiagnostics(tree).length;
};
for (const [name, wrong, right] of [
  [
    "noUncheckedIndexedAccess",
    "export const a = (list: string[]) => list[0].length;",
    "export const a = (list: string[]) => list[0]?.length;",
  ],
  [
    "exactOptionalPropertyTypes",
    "export const a: { b?: string } = { b: undefined };",
    "export const a: { b?: string } = {};",
  ],
]) {
  const old = errors(wrong),
    now = errors(right);
  tell(old === 1 && now === 0, name, "types", old, now, "tsconfig.json");
}
process.exit(bad ? 1 : 0);
