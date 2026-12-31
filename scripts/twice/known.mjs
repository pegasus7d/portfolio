/**
 * What `bun run twice` leaves out, and why. This is the only place for exceptions. Each place is "file#name": the function
 * or constant at the top of the file, or the selector in a style file. When a line here leaves nothing out any more,
 * `bun run twice` asks you to delete it.
 */
const CHOICES = "The buttons that let you choose get one style in the job \"sameness\" (1 Jan 2027). Delete this line then";
const WORLD = "The branch world is rewriting this file (1 Jan 2027). Look again when that is merged";
export const KNOWN = [
  { places: ["eslint-rules/names.mjs#toPx", "eslint-rules/names.mjs#toMs"], why: "Two short lines side by side, for other units, and only a size may be negative. One helper for both would be harder to read" },
  { places: ["components/demos/ClaudeSkills.tsx#ClaudeSkills", "components/demos/Compile.tsx#Compile", "components/play/Playground.tsx#Playground"], why: CHOICES },
  { places: ["components/graph/flow.css#.fl-tabs button", "components/harbour/harbour.css#.hb-roles button", "components/play/play.css#.pg-tabs button"], why: CHOICES },
  { places: ["components/play/play.css#.sk", "components/play/play.css#.st-tabs button"], why: CHOICES },
  { places: ["components/harbour/harbour.css#.hb-more summary", "components/play/showcase.css#.more-work > summary"], why: WORLD },
  { places: ["components/play/Voyage.tsx#Sea"], why: WORLD },
  { places: ["components/lighthouse/world/island.ts#buildTower"], why: WORLD },
  { places: ["components/lighthouse/world/island.ts#tint", "components/lighthouse/world/life.ts#buildBoat"], why: WORLD },
  { places: ["components/demos/Posts.tsx#MergeFiles", "components/stageshow/PostScene.tsx#Merge"], why: "A demo to play with and a film of it on the card. Four lines of drawing, and the film has its own sizes and may change alone" },
  { places: ["components/demos/more.css#.ck-bar", "components/play/play.css#.jb-track"], why: "Two progress bars, in style files of different pages. Shared, they would go into app/globals.css, and every page would carry them. For the job \"sameness\" to decide" },
  { places: ["scripts/bench/jobs.mjs#open", "tests/e2e/site.ts#test"], why: "Both listen for errors on the page. A test must fail on one, a measurement must count it and go on, and scripts cannot import TypeScript" },
];
