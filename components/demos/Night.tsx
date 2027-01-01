"use client";

import type { ReactNode } from "react";
import Tale, { Says } from "./Tale";
import { useStory } from "./useStory";
import type { Telling } from "./useStory";
import "./night.css";

/** The seven stages of a film, as on the page below */
const STEPS = ["Script", "Shots", "Voice", "Captions", "Pictures", "Assemble", "Film"];
/** The step that is interrupted */
const DARK = 4;

interface Scene {
  says: ReactNode;
  /** Steps that are done */
  done: number;
  works: boolean;
  power: boolean;
  /** What stands on the screen while there is no film */
  screen: string;
}
const BEGIN: Scene = {
  says: "He has a page of notes, and no camera.",
  done: 0,
  works: false,
  power: true,
  screen: "No film yet",
};

async function tell({ show, wait, read, ask }: Telling<Scene>) {
  show({ works: true, screen: "Working on it", says: "The notes become a script, shots and a voice." });
  await read(0);
  for (let done = 1; done <= DARK; done++) {
    await wait(620);
    show({ done });
  }
  show({ says: "Now the pictures. They take the longest." });
  await read(1300);
  show({
    power: false,
    works: false,
    screen: "",
    says: (
      <>
        <b>The power is gone.</b> Four of seven steps were done. Is it all lost?
      </>
    ),
  });
  await wait(700);
  await ask("Turn it back on");
  show({
    power: true,
    screen: "Going on with the pictures",
    says: (
      <>
        <b>All four are still there.</b> Each step is saved when it is done, so it goes on with the pictures.
      </>
    ),
  });
  await read(1100);
  show({ works: true });
  for (let done = DARK + 1; done <= STEPS.length; done++) {
    await wait(850);
    show({ done });
  }
  show({
    works: false,
    says: (
      <>
        <b>Done, and he can go to bed.</b> A real film takes longer than this one.
      </>
    ),
  });
}

/** by hand: one picture of a small film. The colours have names in night.css */
function Film() {
  return (
    <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path fill="var(--nt-sky)" d="M0 0h400v225H0z" />
      <path fill="var(--nt-sea)" d="M0 160h400v65H0z" />
      <g className="nt-beam">
        <path d="M232 66L560-40v210z" />
        <path d="M232 66L-120-10v150z" />
      </g>
      <path fill="var(--nt-rock)" d="M140 170q92-46 184 0z" />
      <path fill="var(--nt-tower)" d="M221 78h22l8 78h-38z" />
      <path fill="var(--nt-rock)" d="M219 98h26l2 17h-30zM215 132h34l2 15h-38z" />
      <path fill="var(--nt-light)" d="M223 57h18v21h-18z" />
      <path fill="var(--nt-roof)" d="M220 57l12-15 12 15z" />
      <text x="200" y="204" fontSize="15" textAnchor="middle" fill="var(--white)">
        A small lamp can be seen from far away.
      </text>
    </svg>
  );
}

/** A teacher needs a film by morning, and at eleven at night the power goes. Only one step is done twice. */
export default function Night() {
  const story = useStory(BEGIN, ["Make my film"], tell);
  const { says, done, works, power, screen } = story.scene;
  const ready = done === STEPS.length;
  return (
    <Tale
      who="It is eleven at night. Mr. Okoro needs a film for his lesson tomorrow morning."
      foot="A made-up teacher. The steps are the real ones."
      title="Studio"
      dark={!power}
      story={story}
      picture={
        <div className="nt-room">
          <div className="nt-screen" data-ready={ready || undefined}>
            <Film />
            <p>{screen}</p>
          </div>
          <ol className="nt-cans" aria-hidden="true">
            {STEPS.map((name, i) => (
              <li key={name} data-state={i < done ? "done" : works && i === done ? "now" : undefined} />
            ))}
          </ol>
        </div>
      }
    >
      <p className="nt-notes">
        <b>How does a lighthouse work?</b>A small lamp. A big lens that turns. Ships see it from far away.
      </p>
      <ol className="nt-steps">
        {STEPS.map((name, i) => (
          <li key={name} data-state={i < done ? "done" : i === done && works ? "now" : undefined}>
            {name}
            <span>{i < done ? "Saved" : i === done && works ? "Working" : ""}</span>
          </li>
        ))}
      </ol>
      <Says>{says}</Says>
    </Tale>
  );
}
