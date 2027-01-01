"use client";

import type { ReactNode } from "react";
import Tale, { Says } from "./Tale";
import { useStory } from "./useStory";
import type { Telling } from "./useStory";
import "./bills.css";

const WEEK = [
  { day: "Mon", cost: 9 },
  { day: "Tue", cost: 10 },
  { day: "Wed", cost: 10 },
  { day: "Thu", cost: 41 },
  { day: "Fri", cost: 9 },
  { day: "Sat", cost: 3 },
  { day: "Sun", cost: 3 },
];
/** The five helpers on Thursday. Together they cost what the bill of that day says. */
const HELPERS = [
  { name: "Orders", cost: 3, done: 80 },
  { name: "Letters", cost: 2, done: 64 },
  { name: "Stock", cost: 33, done: 0 },
  { name: "Menus", cost: 2, done: 51 },
  { name: "Nights", cost: 1, done: 20 },
];
/** The other four together */
const OTHERS = HELPERS.reduce((sum, { cost, done }) => (done ? sum + cost : sum), 0);
const TRIES = 312;
/** When the alert comes, a week later */
const SOON = 20;

interface Scene {
  says: ReactNode;
  /** What the dashboard shows by now */
  shown: "week" | "people" | "helpers";
  /** How often the stock helper has asked */
  tries: number;
  stuck: boolean;
  alert: "" | "on" | "came";
  /** It is the Thursday after */
  later: boolean;
}
const BEGIN: Scene = {
  says: "Seven days, seven bills. One of them nearly touches the floor.",
  shown: "week",
  tries: 0,
  stuck: false,
  alert: "",
  later: false,
};

async function tell({ show, wait, read, ask }: Telling<Scene>) {
  /** The helper asks again and again */
  const askUntil = async (end: number, step: number) => {
    for (let tries = step; tries < end; tries += step) {
      show({ tries });
      await wait(90);
    }
    show({ tries: end });
  };
  show({
    shown: "people",
    says: (
      <>
        As many people as on Wednesday. <b>So it was not the new ones.</b>
      </>
    ),
  });
  await wait(500);
  await ask("Then who was it?");
  show({ shown: "helpers", stuck: true, says: "Five AI helpers work here. Four did their job." });
  await read(700);
  await askUntil(TRIES, 24);
  show({
    says: (
      <>
        <b>The stock helper asked {TRIES} times and got no answer.</b>
      </>
    ),
  });
  await ask("Alert me next time");
  show({ alert: "on", stuck: false, says: "The alert is on. You can go back to your own work." });
  await wait(500);
  await ask("One week later");
  show({ later: true, stuck: true, tries: 0, says: "The stock helper gets no answer again." });
  await read(600);
  await askUntil(SOON, 2);
  show({
    alert: "came",
    stuck: false,
    says: (
      <>
        <b>This time it cost $2.</b> And nobody had to watch the charts.
      </>
    ),
  });
}

/** Everybody blames the new people for the AI bill. Three looks later it is clear who it was, and next time a message comes first. */
export default function Bills() {
  const story = useStory(BEGIN, ["Look at Thursday"], tell);
  const { says, shown, tries, stuck, alert, later } = story.scene;
  const helpers = shown === "helpers";
  /** What the stock helper cost on the Thursday that is on the screen: ten questions are a dollar */
  const stock = later ? Math.floor(tries / 10) : 33;
  return (
    <Tale
      who="The AI bill is far too high. Everybody blames the two new people."
      foot="A made-up company with made-up numbers."
      title="AI costs"
      bar={
        <span className="bl-alert" data-on={alert || undefined}>
          Alert {alert ? "on" : "off"}
        </span>
      }
      story={story}
      picture={
        <div className="bl-wall" data-shown={shown}>
          <div className="bl-line" aria-hidden="true">
            {WEEK.map(({ day, cost }) => (
              <p key={day} className="bl-bill" data-high={cost > 20 || undefined} style={{ "--cost": cost }}>
                {day}
                <b>${cost}</b>
              </p>
            ))}
          </div>
          <ul className="bl-board" aria-hidden={!helpers}>
            {HELPERS.map(({ name, cost, done }) => (
              <li key={name} data-stuck={(!done && stuck) || undefined}>
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  <circle className="bl-face" cx="50" cy="50" r="44" />
                  {Array.from({ length: 12 }, (_, i) => (
                    <path key={i} className="bl-mark" d="M50 12v7" transform={`rotate(${i * 30} 50 50)`} />
                  ))}
                  <g className="bl-hand">
                    <path d="M50 54V20" transform={`rotate(${done - 60} 50 50)`} />
                  </g>
                  <circle cx="50" cy="50" r="5" />
                </svg>
                <b>{name}</b>
                <span>{done ? `${done} tasks done` : tries ? `asked ${tries} times` : "waiting"}</span>
                <em>${done ? cost : stock}</em>
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <Says short>{says}</Says>
      <table className="bl-table">
        <thead>
          <tr>
            <th scope="col">One day</th>
            <th scope="col">Wed</th>
            <th scope="col">Thu</th>
          </tr>
        </thead>
        <tbody>
          {[
            { what: "Cost", wed: "$10", thu: `$${OTHERS + stock}`, on: true, bad: !later },
            { what: "People", wed: "46", thu: "46", on: shown !== "week" },
            { what: "Failed tasks", wed: "2", thu: String(later ? tries : TRIES), on: helpers, bad: true },
          ].map(({ what, wed, thu, on, bad }) => (
            <tr key={what} data-on={on || undefined}>
              <th scope="row">{what}</th>
              <td>{on ? wed : ""}</td>
              <td data-bad={bad || undefined}>{on ? thu : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="bl-message" data-on={alert === "came" || undefined}>
        {alert === "came" && (
          <>
            <b>Alert, just now</b>
            Stock: {SOON} questions, no answer.
          </>
        )}
      </p>
    </Tale>
  );
}
