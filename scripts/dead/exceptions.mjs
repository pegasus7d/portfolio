/**
 * What `bun run dead` leaves out, and why. This is the only place for exceptions.
 * `where` is a file, or a folder ending in "/". Add `name` for one thing in it. When a line here no longer
 * leaves anything out, `bun run dead` asks you to delete it.
 */
export const EXCEPTIONS = [
  {
    where: "components/stageshow/kit/",
    why: "Copied from the Stageshow kit and kept whole, with the parts we do not use",
  },
  {
    where: "scripts/resume.mjs",
    name: "pdftohtml",
    why: "A program on your computer, not a package: brew install poppler",
  },
  {
    where: "scripts/take-back.mjs",
    why: "You run it by hand to take back one step of a big change. AGENTS.md says how",
  },
];
