"use client";

import type { ReactNode } from "react";
import SmallPicture from "@/components/ui/SmallPicture";
import Lantern from "./Lantern";
import Tale, { Says } from "./Tale";
import { useStory } from "./useStory";
import type { Telling } from "./useStory";
import "./mugs.css";

/** by hand: the paint of twelve mugs. Six of them belong to somebody who has not been here. */
const SHELF: { paint: string; who?: string; since?: string }[] = [
  { paint: "#c65b45", who: "Ben", since: "5 weeks ago" },
  { paint: "#c9ced8" },
  { paint: "#9a6fb0", who: "Asha", since: "6 weeks ago" },
  { paint: "#5c8a5a" },
  { paint: "#d9a441", who: "Elena", since: "7 weeks ago" },
  { paint: "#3f7f9c" },
  { paint: "#d9a441" },
  { paint: "#3f7f9c", who: "Carla", since: "5 weeks ago" },
  { paint: "#c65b45" },
  { paint: "#c9ced8", who: "Dev", since: "4 weeks ago" },
  { paint: "#9a6fb0" },
  { paint: "#5c8a5a", who: "Farid", since: "6 weeks ago" },
];
const AWAY = SHELF.flatMap(({ who, since }) => (who && since ? [{ who, since }] : []));
const MOVED = "Elena";
/** Cups of coffee, until the question is asked */
const QUIET = [
  { week: "5 weeks ago", cups: 231 },
  { week: "4 weeks ago", cups: 224 },
  { week: "3 weeks ago", cups: 207 },
  { week: "2 weeks ago", cups: 189 },
  { week: "Last week", cups: 166 },
  { week: "This week", cups: 158 },
];

interface Scene {
  says: ReactNode;
  /** The question is on the screen, and a moment later the answer */
  asked: boolean;
  found: boolean;
  /** Elena has moved away, and only the visitor knows */
  without?: string | undefined;
  /** Who has the message */
  got: string[];
  /** Who came back */
  back: string[];
  /** The servers that send: before, the first one, none for a moment, the second one */
  server: "" | "A" | "down" | "B";
}
const BEGIN: Scene = {
  says: "Fewer coffees every week. Six mugs on your shelf are cold.",
  asked: false,
  found: false,
  got: [],
  back: [],
  server: "",
};

async function tell({ show, wait, read, ask }: Telling<Scene>) {
  show({ asked: true });
  await wait(700);
  show({
    found: true,
    says: (
      <>
        <b>Six regulars have not ordered this month.</b> Shall I write to them?
      </>
    ),
  });
  const all = await ask("Not Elena, she moved", "To all six");
  const to = AWAY.map(({ who }) => who).filter((who) => all || who !== MOVED);
  show(
    all
      ? { says: "All six, then. Still nothing has been sent." }
      : {
          without: MOVED,
          says: (
            <>
              <b>Only you could know that.</b> So I ask before I send anything.
            </>
          ),
        },
  );
  await wait(500);
  await ask(`Yes, send ${to.length}`);
  show({ server: "A", says: "Sending, one by one." });
  await read(500);
  for (const [i, who] of to.entries()) {
    if (i === 2) {
      show({
        server: "down",
        says: (
          <>
            <b>Server A has stopped</b> in the middle of it.
          </>
        ),
      });
      await read(1700);
      show({ server: "B", says: "Server B goes on with the next one." });
      await read(1200);
    }
    show({ got: to.slice(0, i + 1) });
    await wait(480);
    if (who === to.at(-1)) break;
  }
  show({
    says: (
      <>
        <b>Everyone got one message, and nobody got two.</b>
      </>
    ),
  });
  await ask("Look again on Saturday");
  const back = to.filter((who) => who !== "Dev" && who !== MOVED);
  for (let n = 1; n <= back.length; n++) {
    show({ back: back.slice(0, n), server: "" });
    await wait(320);
  }
  show({
    says: (
      <>
        <b>{back.length} mugs are warm again.</b>{" "}
        {all ? "Elena writes that she has moved away." : "Dev needs a little longer."}
      </>
    ),
  });
}

/** A café where every regular has a mug. One question finds the cold ones, and one yes writes to their owners. */
export default function Mugs() {
  const story = useStory(BEGIN, ["Who stopped coming?"], tell);
  const { says, asked, found, without, got, back, server } = story.scene;
  const stateOf = (who?: string) =>
    !who || back.includes(who)
      ? "warm"
      : who === without
        ? "out"
        : got.includes(who)
          ? "got"
          : found
            ? "missed"
            : "cold";
  return (
    <Tale
      who="In Mina's café every regular has a mug. Lately it has been quiet."
      foot="A made-up café. Nothing is really sent."
      title="Mina's café"
      bar={
        <span className="mg-servers" data-on={server || undefined}>
          {(["A", "B"] as const).map((name) => (
            <span key={name}>
              <Lantern lit={server === name} />
              Server {name}
            </span>
          ))}
        </span>
      }
      story={story}
      picture={
        <div className="mg-wall" aria-hidden="true">
          {SHELF.map(({ paint, who }, i) => (
            <div key={i} className="mg-mug" data-state={stateOf(who)}>
              <span>{who}</span>
              <svg viewBox="0 0 64 84" style={{ color: paint }}>
                <path className="mg-steam" d="M22 28q-5-7 0-13t0-12M34 28q5-7 0-13t0-12" />
                <path d="M48 44q13-1 11 13t-14 14" fill="none" stroke="currentColor" strokeWidth="6" />
                <path d="M8 34h42v40q0 8-8 8H16q-8 0-8-8z" fill="currentColor" />
                <ellipse className="mg-coffee" cx="29" cy="35" rx="21" ry="4" />
                <path className="mg-shine" d="M14 42v30" />
              </svg>
            </div>
          ))}
        </div>
      }
    >
      {asked && <p className="mg-question">Who stopped coming?</p>}
      <Says short>{says}</Says>
      <ul className="mg-list" key={String(found)}>
        {!found &&
          QUIET.map(({ week, cups }) => (
            <li key={week}>
              <b>{week}</b>
              <span>{cups} coffees</span>
            </li>
          ))}
        {found &&
          AWAY.map(({ who, since }) => (
            <li key={who} data-state={stateOf(who)}>
              <b>{who}</b>
              <span>
                {who === without
                  ? "Left out"
                  : back.includes(who)
                    ? "Back again"
                    : got.includes(who)
                      ? "Got it, once"
                      : since}
              </span>
            </li>
          ))}
      </ul>
      <p className="mg-note" data-on={found || undefined}>
        <span>
          <SmallPicture src="/icons/apps/whatsapp.svg" alt="" width={16} height={16} loading="eager" />
          The message
        </span>
        Your mug misses you. The next coffee is on us.
      </p>
    </Tale>
  );
}
