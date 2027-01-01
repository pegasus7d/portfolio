/**
 * What `bun run twice` leaves out, and why. This is the only place for exceptions. Each place is "file#name": the function
 * or constant at the top of the file, or the selector in a style file. When a line here leaves nothing out any more,
 * `bun run twice` asks you to delete it.
 */
const WORLD = "The branch world is rewriting this file (1 Jan 2027). Look again when that is merged";
export const KNOWN = [
  {
    places: ["eslint-rules/names.mjs#toPx", "eslint-rules/names.mjs#toMs"],
    why: "Two short lines side by side, for other units, and only a size may be negative. One helper for both would be harder to read",
  },
  { places: ["components/play/Voyage.tsx#Sea"], why: WORLD },
  { places: ["components/lighthouse/world/island.ts#buildTower"], why: WORLD },
  {
    places: ["components/lighthouse/world/island.ts#tint", "components/lighthouse/world/life.ts#buildBoat"],
    why: WORLD,
  },
  {
    places: ["components/demos/Posts.tsx#MergeFiles", "components/stageshow/PostScene.tsx#Merge"],
    why: "A demo to play with and a film of it on the card. Four lines of drawing, and the film has its own sizes and may change alone",
  },
];
