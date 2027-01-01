"use client";

import type { ReactNode } from "react";
import Lantern from "./Lantern";
import Tale, { Says } from "./Tale";
import { useStory } from "./useStory";
import type { Telling } from "./useStory";
import "./friday.css";

const CHECKS = ["Backend", "Screens", "Engine", "Docs"];
/** The check that says no the first time */
const BREAKS = 1;

interface Helper {
  at: string;
  works: boolean;
  /** What it cost so far, in cents */
  cents: number;
}
interface Scene {
  says: ReactNode;
  repair: Helper;
  note: Helper;
  checks: ("" | "yes" | "no")[];
  sent: boolean;
}
const IDLE: Helper = { at: "Waiting for you", works: false, cents: 0 };
const BEGIN: Scene = {
  says: "You have AI helpers, and one page to see them all.",
  repair: IDLE,
  note: IDLE,
  checks: CHECKS.map(() => ""),
  sent: false,
};
const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

async function tell({ show, wait, read, ask }: Telling<Scene>) {
  let repair: Helper = { at: "Looking for the fault", works: true, cents: 0 },
    note: Helper = { at: "Writing", works: true, cents: 0 };
  show({
    repair,
    note,
    says: "One looks for the fault, one writes to the shop. You see what each of them does and costs.",
  });
  await read(0);
  for (let n = 0; n < 4; n++) {
    await wait(350);
    repair = { ...repair, cents: repair.cents + 3 };
    note = { ...note, cents: note.cents + 1 };
    show({ repair, note });
  }
  repair = { ...repair, at: "“Found it. Repaired!”", works: false };
  note = { ...note, at: "Ready. Waiting for you.", works: false };
  show({ repair, note, says: "That was quick. Shall we believe it?" });
  await ask("Check it first");
  const checks: Scene["checks"] = CHECKS.map(() => "");
  for (let i = 0; i <= BREAKS; i++) {
    await wait(450);
    checks[i] = i === BREAKS ? "no" : "yes";
    show({ checks: [...checks] });
  }
  repair = { ...repair, at: "Back to work", works: true };
  show({
    repair,
    says: (
      <>
        <b>“Repaired” was not true.</b> It still breaks on a phone, so the work is refused and goes back.
      </>
    ),
  });
  await read(400);
  for (let n = 0; n < 6; n++) {
    await wait(400);
    repair = { ...repair, cents: repair.cents + 3 };
    show({ repair });
  }
  for (let i = 0; i < CHECKS.length; i++) {
    checks[i] = "yes";
    show({ checks: [...checks] });
    await wait(240);
  }
  repair = { ...repair, at: "Ready. Waiting for you.", works: false };
  show({
    repair,
    says: (
      <>
        <b>Now it is true.</b> Both are ready, and both wait. Nothing has left this page yet.
      </>
    ),
  });
  await ask("Send both");
  show({ sent: true, repair: { ...repair, at: "Sent" }, note: { ...note, at: "Sent" } });
  await wait(600);
  show({
    says: (
      <>
        <b>People can pay again, for {money(repair.cents + note.cents)} of AI.</b> Have a good weekend.
      </>
    ),
  });
}

/** Friday evening. A helper says that it is repaired, the check says that it is not, and nothing leaves without a press. */
export default function Friday() {
  const story = useStory(BEGIN, ["Put two helpers on it"], tell);
  const { says, repair, note, checks, sent } = story.scene;
  return (
    <Tale
      who="Friday, ten to six. Nobody can pay in the shop, and you would like to go home."
      foot="A made-up shop with made-up costs."
      title="Command Center"
      bar={<span className="fr-cost">{money(repair.cents + note.cents)} so far</span>}
      story={story}
      picture={
        <div className="fr-lamp" data-open={sent || undefined}>
          <svg viewBox="0 0 320 400" aria-hidden="true">
            <circle className="fr-ray" cx="160" cy="170" r="200" />
            <path className="fr-stand" d="M138 306h44l10 48h44v18H84v-18h44z" />
            <circle className="fr-rim" cx="160" cy="170" r="138" />
            <circle className="fr-light" cx="160" cy="170" r="118" />
            {Array.from({ length: 8 }, (_, i) => {
              const y = 58 + i * 28.5,
                half = Math.sqrt(Math.max(0, 118 ** 2 - (y + 13 - 170) ** 2));
              return <rect key={i} className="fr-slat" x={160 - half} y={y} width={half * 2} height="25" rx="2" />;
            })}
            <circle className="fr-ring" cx="160" cy="170" r="128" />
          </svg>
          <p>{sent ? "Open. You sent it." : "Closed. Nothing goes out."}</p>
        </div>
      }
    >
      {[
        { name: "Repair the checkout", helper: repair, tested: true },
        { name: "Write a note to the shop", helper: note, tested: false },
      ].map(({ name, helper, tested }) => (
        <section key={name} className="fr-helper" aria-label={name}>
          <Lantern lit={helper.works} />
          <p>
            <b>{name}</b>
            <span>{helper.at}</span>
          </p>
          <em>{money(helper.cents)}</em>
          {tested && (
            <ul>
              {CHECKS.map((check, i) => (
                <li key={check} data-says={checks[i]}>
                  {check}
                  <span className="sr-only">
                    {checks[i] === "yes" ? " passed" : checks[i] === "no" ? " failed" : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <Says>{says}</Says>
    </Tale>
  );
}
