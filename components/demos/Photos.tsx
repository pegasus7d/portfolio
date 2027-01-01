"use client";

import { Prompt } from "@/components/stageshow/kit/window";
import Tale from "./Tale";
import { useStory } from "./useStory";
import type { Telling } from "./useStory";
import "./photos.css";

/** The file name of each photo, which says where it belongs, then what is on it and where it lies before anybody has tidied up: from the left and the top in percent, and how askew */
const PHOTOS = [
  { name: "sea-1", of: "sea", sky: "var(--ph-peach)", x: 2, y: 4, turn: -9 },
  { name: "sea-2", of: "sea", sky: "var(--ph-rose)", x: 62, y: 1, turn: 11 },
  { name: "sea-3", of: "sea", sky: "var(--ph-blue)", x: 34, y: 50, turn: 6 },
  { name: "sea-4", of: "sea", sky: "var(--ph-sand)", x: 80, y: 54, turn: -7 },
  { name: "alps-1", of: "hill", sky: "var(--ph-blue)", x: 22, y: 16, turn: 13 },
  { name: "alps-2", of: "hill", sky: "var(--ph-peach)", x: 46, y: 27, turn: -11 },
  { name: "alps-3", of: "hill", sky: "var(--ph-pale)", x: 0, y: 55, turn: 8 },
  { name: "alps-4", of: "hill", sky: "var(--ph-blue)", x: 71, y: 28, turn: 5 },
  { name: "rufus-1", of: "asleep", sky: "var(--ph-grass)", x: 40, y: 2, turn: -5 },
  { name: "rufus-2", of: "awake", sky: "var(--ph-grass)", x: 84, y: 12, turn: 9 },
  { name: "rufus-3", of: "awake", sky: "var(--ph-sand)", x: 17, y: 62, turn: -13 },
  { name: "rufus-4", of: "asleep", sky: "var(--ph-blue)", x: 58, y: 60, turn: 9 },
];
const FOLDERS = ["Sea", "Mountains", "Rufus"];
/** The two that look the same to a computer, side by side */
const TWINS = [8, 9];

interface Line {
  as: "typed" | "step" | "bin" | "asks" | "says" | "done";
  words: string;
}
interface Scene {
  lines: Line[];
  photos: "mess" | "twins" | "tidy";
}
const FIRST = "sort my holiday photos into folders by file name and clear out the doubles";
const SECOND = "sort my holiday photos into folders by file name and keep every photo";
const BEGIN: Scene = { lines: [{ as: "typed", words: FIRST }], photos: "mess" };

async function tell({ show, wait, ask }: Telling<Scene>) {
  let lines = BEGIN.lines;
  const print = async (as: Line["as"], words: string, change: Partial<Scene> = {}) => {
    lines = [...lines, { as, words }];
    show({ ...change, lines });
    await wait(380);
  };
  await print("says", "Planned, nothing has run yet:");
  await print("step", "1  List the photos");
  await print("step", "2  Sort them into folders");
  await print("bin", "3  Put doubles in the bin", { photos: "twins" });
  await print("asks", "Run this? y/n");
  await ask("No, keep both");
  await print("says", "Stopped. Nothing was touched.", { photos: "mess" });
  await print("typed", SECOND);
  await print("says", "Planned, nothing has run yet:");
  await print("step", "1  List the photos");
  await print("step", "2  Sort them into folders");
  await print("asks", "Run this? y/n");
  await ask("Yes, do it");
  await print("done", "✓  Found 12 photos");
  await print("done", "✓  sea-1 to sea-4      Sea", { photos: "tidy" });
  await print("done", "✓  alps-1 to alps-4    Mountains");
  await print("done", "✓  rufus-1 to rufus-4  Rufus");
  await print("says", "Done. No photo was lost.");
}

/** by hand: the shapes of a small photo. The colours have names in photos.css */
function Picture({ of, sky }: { of: string; sky: string }) {
  return (
    <svg viewBox="0 0 60 50" preserveAspectRatio="none">
      <path fill={sky} d="M0 0h60v50H0z" />
      {of === "sea" && (
        <>
          <circle cx="40" cy="20" r="8" fill="var(--ph-sun)" />
          <path fill="var(--ph-sea)" d="M0 28h60v22H0z" />
          <path d="M0 36q8-4 15 0t15 0 15 0 15 0" stroke="var(--ph-foam)" strokeWidth="2" fill="none" />
        </>
      )}
      {of === "hill" && (
        <>
          <path fill="var(--ph-far)" d="M-4 50l24-38 24 38z" />
          <path fill="var(--ph-near)" d="M20 50l20-28 24 28z" />
          <path fill="var(--ph-snow)" d="M20 12l-5 9 5-2 4 3 3-3z" />
        </>
      )}
      {(of === "asleep" || of === "awake") && (
        <g transform={of === "asleep" ? "translate(0 5)" : undefined}>
          <ellipse cx="30" cy="30" rx="15" ry="14" fill="var(--ph-fur)" />
          <path d="M17 20q-9 2-7 16 7 1 9-9zM43 20q9 2 7 16-7 1-9-9z" fill="var(--ph-ear)" />
          <ellipse cx="30" cy="36" rx="7" ry="5.5" fill="var(--ph-snout)" />
          <ellipse cx="30" cy="33.5" rx="3" ry="2.2" fill="var(--ph-eye)" />
          {of === "awake" ? (
            <>
              <circle cx="24" cy="26" r="2.6" fill="var(--ph-eye)" />
              <circle cx="36" cy="26" r="2.6" fill="var(--ph-eye)" />
              <path d="M28 39q2 6 4 0z" fill="var(--ph-tongue)" />
            </>
          ) : (
            <path d="M21 27q3 2 6 0M33 27q3 2 6 0" stroke="var(--ph-eye)" strokeWidth="1.6" fill="none" />
          )}
        </g>
      )}
    </svg>
  );
}

/** Where a photo lies now */
function place(i: number, photos: Scene["photos"]) {
  const photo = PHOTOS[i];
  if (!photo) return {};
  const twin = TWINS.indexOf(i);
  if (photos === "twins" && twin >= 0) return { "--x": 19 + twin * 45, "--y": 32, "--turn": "0deg", "--big": 2.2 };
  if (photos !== "tidy") return { "--x": photo.x, "--y": photo.y * 1.25, "--turn": `${photo.turn}deg` };
  return {
    "--x": Math.floor(i / 4) * 34 + (i % 2) * 16.2,
    "--y": 16 + Math.floor((i % 4) / 2) * 32,
    "--turn": "0deg",
  };
}

/** One sentence becomes a plan. It would have put the best photo in the bin, and that can be seen before anything happens. */
export default function Photos() {
  const story = useStory(BEGIN, ["Make a plan"], tell);
  const { lines, photos } = story.scene;
  return (
    <Tale
      who="Twelve holiday photos lie all over the place. You want them tidy."
      foot="Made-up photos. Nothing real is moved."
      title="intentflow"
      terminal
      story={story}
      picture={
        <div className="ph-desk" data-photos={photos}>
          {PHOTOS.map(({ name, of, sky }, i) => (
            <div
              key={name}
              className="ph-photo"
              data-twin={(photos === "twins" && TWINS.includes(i)) || undefined}
              style={place(i, photos)}
            >
              <Picture of={of} sky={sky} />
              <span>{name}</span>
            </div>
          ))}
          {FOLDERS.map((name, i) => (
            <span key={name} className="ph-folder" style={{ "--x": i * 34 }}>
              {name}
            </span>
          ))}
          <p className="ph-look" aria-live="polite">
            {photos === "twins" && "These two would count as doubles. But only in one of them does Rufus look at you."}
          </p>
        </div>
      }
    >
      <div className="ph-lines" aria-live="polite">
        {/* never changes: a terminal only writes more lines */}
        {lines.map(({ as, words }, i) =>
          as === "typed" ? (
            <Prompt key={i}>{words}</Prompt>
          ) : (
            <p key={i} data-as={as}>
              {words}
            </p>
          ),
        )}
      </div>
    </Tale>
  );
}
