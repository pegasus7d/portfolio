"use client";

import type { ReactNode } from "react";
import { FACTS } from "@/lib/facts";
import Lantern from "./Lantern";
import Tale, { Says } from "./Tale";
import { useStory } from "./useStory";
import type { Telling } from "./useStory";
import "./goal.css";

/** Twelve parents filmed the same goal. The first video is yours. */
const VIDEOS = 12;
const PIECES = 4;

interface Scene {
  says: ReactNode;
  state: "Not sent yet" | "In the queue" | "In four pieces" | "Ready";
  /** How many videos still wait. Yours leaves first. */
  waiting: number;
  sent: boolean;
  /** How many machines are on, and what they work on */
  on: number;
  yours: boolean;
  /** The pieces of your video that are done */
  done: number;
}
const BEGIN: Scene = {
  says: "Your video is the gold one. One machine is always awake.",
  state: "Not sent yet",
  waiting: 1,
  sent: false,
  on: 1,
  yours: false,
  done: 0,
};

async function tell({ show, wait, read, ask }: Telling<Scene>) {
  show({ sent: true, waiting: VIDEOS, state: "In the queue", says: "Everybody sends at the same moment." });
  await read(900);
  show({
    waiting: VIDEOS - 1,
    state: "In four pieces",
    yours: true,
    says: (
      <>
        The queue is long, so <b>all {FACTS.workers} machines wake up</b>. Four of them take a piece of yours.
      </>
    ),
  });
  for (let on = 2; on <= FACTS.workers; on++) {
    show({ on });
    await wait(200);
  }
  for (let done = 1; done <= PIECES; done++) {
    await wait(450);
    show({ done });
  }
  await read(300);
  show({
    state: "Ready",
    yours: false,
    says: (
      <>
        <b>Goal!</b> The four pieces are one video again, and the cheer fits the picture.
      </>
    ),
  });
  for (let waiting = VIDEOS - 2; waiting >= 0; waiting--) {
    await wait(200);
    show({ waiting });
  }
  await ask("And when all have gone home?");
  show({ says: "No more videos in the queue." });
  await read(600);
  for (let on = FACTS.workers - 1; on >= 1; on--) {
    await wait(550);
    show({ on });
  }
  show({
    says: (
      <>
        <b>Four machines sleep again.</b> Before, they all stayed on, for nothing.
      </>
    ),
  });
}

/** by hand: a goal on a pitch. The colours have names in goal.css */
function Pitch() {
  return (
    <svg viewBox="0 0 220 124" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path fill="var(--go-sky)" d="M0 0h220v124H0z" />
      <path fill="var(--go-grass)" d="M0 66h220v58H0z" />
      <path
        className="go-net"
        d="M118 26v46M132 26v46M146 26v46M160 26v46M174 26v46M188 26v46M106 38h96M106 50h96M106 62h96"
      />
      <path className="go-posts" d="M106 74V26h96v48" />
      <g className="go-ball">
        <circle cx="36" cy="102" r="9" fill="var(--white)" />
        <path d="M36 97l5 3.5-2 6h-6l-2-6z" fill="var(--paper-ink)" />
      </g>
    </svg>
  );
}

/** The final whistle, and everybody sends the same goal at once. Machines wake up, and go back to sleep. */
export default function Goal() {
  const story = useStory(BEGIN, ["Send my goal"], tell);
  const { says, state, waiting, sent, on, yours, done } = story.scene;
  return (
    <Tale
      who="The whistle blows. Twelve parents filmed the winning goal, and all send it now."
      foot="A made-up team with made-up videos."
      title="Team videos"
      story={story}
      picture={
        <div className="go-bench">
          <div
            className="go-queue"
            role="img"
            aria-label={waiting === 1 ? "1 video is waiting" : `${waiting} videos are waiting`}
          >
            {Array.from({ length: VIDEOS }, (_, i) => {
              const state = sent ? (i >= VIDEOS - waiting ? "here" : undefined) : i ? "phone" : "here";
              return <i key={i} data-state={state} data-mine={!i || undefined} style={{ "--n": i }} />;
            })}
          </div>
          <ol className="go-lamps">
            {Array.from({ length: FACTS.workers }, (_, i) => (
              <li key={i} data-yours={(yours && i < PIECES && i < on && i >= done) || undefined}>
                <Lantern lit={i < on} />
                {i >= on
                  ? "asleep"
                  : yours && i < PIECES && i >= done
                    ? "yours"
                    : sent && waiting
                      ? "working"
                      : "awake"}
              </li>
            ))}
          </ol>
        </div>
      }
    >
      <div className="go-video" data-ready={state === "Ready" || undefined}>
        <Pitch />
        <div className="go-pieces" aria-hidden="true">
          {Array.from({ length: PIECES }, (_, i) => (
            <i key={i} data-done={i < done || undefined} />
          ))}
        </div>
        <p>
          <b>The winning goal</b>
          <span>{state}</span>
        </p>
      </div>
      <Says>{says}</Says>
    </Tale>
  );
}
