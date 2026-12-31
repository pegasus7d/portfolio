/**
 * What `bun run twice` leaves out, and why. This is the only place for exceptions. Each place is "file#name": the function
 * or constant at the top of the file, or the selector in a style file. When a line here leaves nothing out any more,
 * `bun run twice` asks you to delete it.
 */
const EFFECTS = "Being moved into one shared part on the branch effects (1 Jan 2027). Delete this line when that is merged";
const CHOICES = "The buttons that let you choose get one style in the job \"sameness\", after effects (1 Jan 2027). Delete this line then";
const WORLD = "The branch world is rewriting this file (1 Jan 2027). Look again when that is merged";
export const KNOWN = [
  { places: ["components/projects/SystemDiagram.tsx#SystemDiagram", "hooks/useInView.ts#useInView"], why: EFFECTS },
  { places: ["components/stageshow/PostScene.tsx#PostScene", "components/stageshow/ProjectScene.tsx#useWidth"], why: EFFECTS },
  { places: ["components/play/Chapters.tsx#Chapters", "components/play/Story.tsx#Story"], why: EFFECTS },
  { places: ["components/demos/ClaudeSkills.tsx#ClaudeSkills", "components/demos/Compile.tsx#Compile", "components/play/Playground.tsx#Playground"], why: CHOICES },
  { places: ["components/graph/flow.css#.fl-tabs button", "components/harbour/harbour.css#.hb-roles button", "components/play/play.css#.pg-tabs button"], why: CHOICES },
  { places: ["components/play/play.css#.sk", "components/play/play.css#.st-tabs button"], why: CHOICES },
  { places: ["components/harbour/harbour.css#.hb-more summary", "components/play/showcase.css#.more-work > summary"], why: WORLD },
  { places: ["components/play/Voyage.tsx#Sea"], why: WORLD },
  { places: ["components/lighthouse/world/island.ts#buildTower"], why: WORLD },
  { places: ["components/lighthouse/world/island.ts#tint", "components/lighthouse/world/life.ts#buildBoat"], why: WORLD },
  { places: ["components/demos/Posts.tsx#MergeFiles", "components/stageshow/PostScene.tsx#Merge"], why: "A demo to play with and a film of it on the card. Four lines of drawing, and the film has its own sizes and may change alone" },
  { places: ["components/demos/more.css#.ck-bar", "components/play/play.css#.jb-track"], why: "Two progress bars, in style files of different pages. Shared, they would go into app/globals.css, and every page would carry them. For the job \"sameness\" to decide" },
];
