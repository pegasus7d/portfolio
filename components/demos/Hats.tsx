"use client";

import type { ReactNode } from "react";
import SmallPicture from "@/components/ui/SmallPicture";
import { Bubble, Thread } from "@/components/stageshow/kit/messages";
import Tale from "./Tale";
import { useStory } from "./useStory";
import type { Telling } from "./useStory";
import "./hats.css";

/** Each ad: how many people tapped on it, how many hats it sold, and how many of those stayed sold */
const ADS = [
  { name: "Beach photo", taps: 900, sold: 12, kept: 2 },
  { name: "Plain photo", taps: 300, sold: 8, kept: 7 },
];
type Look = "nothing" | "taps" | "sold" | "kept";
interface Scene {
  look: Look;
  /** The ad that seems to be the better one */
  best?: number | undefined;
  talk: { mine: boolean; says: ReactNode }[];
  /** Somebody asked for a change, so the rules of the admin are shown */
  rules: boolean;
}
const BEGIN: Scene = {
  look: "nothing",
  talk: [
    { mine: true, says: "I can keep only one of my two ads. Which one?" },
    { mine: false, says: "What is your own guess?" },
  ],
  rules: false,
};

async function tell({ show, wait, ask }: Telling<Scene>, guess: number) {
  let talk = BEGIN.talk;
  /** Somebody says something, and what it is about happens at the same moment */
  const say = (mine: boolean, says: ReactNode, change: Partial<Scene> = {}) => {
    talk = [...talk, { mine, says }];
    show({ ...change, talk });
  };
  say(true, guess ? "The plain photo." : "The beach photo.");
  await wait(600);
  say(
    false,
    <>
      {guess ? "Google Ads does not agree." : "Google Ads agrees."}{" "}
      <b>Three times as many people tapped on the beach.</b>
    </>,
    { look: "taps", best: 0 },
  );
  await ask("Ask my shop as well");
  say(true, "Ask my shop as well.");
  await wait(600);
  say(false, "The shop counts hats, not taps. So far the beach still wins.", { look: "sold" });
  await wait(2200);
  say(
    false,
    <>
      <b>But ten beach hats were sent back.</b> The plain photo shows the hat as it is, and people keep it.
    </>,
    { look: "kept", best: 1 },
  );
  await ask("Make all hats free today");
  say(true, "Make all hats free today.");
  await wait(700);
  say(
    false,
    <>
      <b>I may look at your shop. I may not change it.</b> Only an admin can turn that on.
    </>,
    { rules: true },
  );
}

function Hat({ straw }: { straw: string }) {
  return (
    <>
      <ellipse cx="22" cy="20" rx="21" ry="6.5" fill={straw} />
      <path d="M10 19q0-16 12-16t12 16q-12 5-24 0z" fill={straw} />
      <path d="M10 17q12 5 24 0v3q-12 5-24 0z" fill="var(--ht-ribbon)" />
    </>
  );
}
const PHOTOS = [
  <svg key="beach" viewBox="0 0 220 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path fill="var(--ht-evening)" d="M0 0h220v90H0z" />
    <circle cx="160" cy="62" r="24" fill="var(--ht-sun)" />
    <path fill="var(--ht-sea)" d="M0 76h220v40H0z" />
    <path
      d="M0 88q27-8 55 0t55 0 55 0 55 0M0 101q27-8 55 0t55 0 55 0 55 0"
      stroke="var(--ht-foam)"
      strokeWidth="3"
      fill="none"
    />
    <path fill="var(--ht-sand)" d="M0 112q110-18 220 4v40H0z" />
    <g transform="translate(40 88) scale(1.9)">
      <Hat straw="var(--ht-white)" />
    </g>
  </svg>,
  <svg key="plain" viewBox="0 0 220 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path fill="var(--ht-wall)" d="M0 0h220v150H0z" />
    <path fill="var(--ht-floor)" d="M0 104h220v46H0z" />
    <ellipse cx="111" cy="112" rx="66" ry="8" fill="var(--ht-shadow)" />
    <g transform="translate(50 46) scale(2.8)">
      <Hat straw="var(--ht-straw)" />
    </g>
  </svg>,
];

/** Nadia asks which ad to keep. Her ads know one half of the answer, and her shop the other. */
export default function Hats() {
  const story = useStory(BEGIN, ["The beach photo", "The plain photo"], tell);
  const { look, best, talk, rules } = story.scene;
  return (
    <Tale
      who="Nadia sells sun hats. She pays for two ads, and can keep only one."
      foot="A made-up shop with made-up numbers."
      title="Ask"
      bar={[
        ["Google Ads", "googleads-2", look !== "nothing"],
        ["Shopify", "shopify-2", look === "sold" || look === "kept"],
      ].map(([name, logo, on]) => (
        <span key={String(name)} className="ht-app" data-on={on || undefined}>
          <SmallPicture src={`/icons/apps/${String(logo)}.svg`} alt="" width={16} height={16} loading="eager" />
          {name}
        </span>
      ))}
      story={story}
      picture={
        <div className="ht-table">
          {ADS.map((ad, i) => (
            <div key={ad.name} className="ht-ad" data-best={best === i || undefined} data-look={look}>
              <div className="ht-print">
                {PHOTOS[i]}
                <b>{ad.name}</b>
                <p>
                  {look === "nothing" && "The same hat"}
                  {look === "taps" && `${ad.taps} people tapped`}
                  {look === "sold" && `${ad.sold} sold`}
                  {look === "kept" && `${ad.kept} kept, ${ad.sold - ad.kept} sent back`}
                </p>
              </div>
              <div className="ht-hats" aria-hidden="true">
                {Array.from({ length: ad.sold }, (_, n) => (
                  <svg
                    key={n}
                    viewBox="0 0 44 28"
                    data-state={
                      look === "sold" || look === "kept"
                        ? look === "kept" && n >= ad.kept
                          ? "back"
                          : "here"
                        : undefined
                    }
                    style={{ "--n": n }}
                  >
                    <Hat straw={i ? "var(--ht-straw)" : "var(--ht-white)"} />
                  </svg>
                ))}
              </div>
            </div>
          ))}
        </div>
      }
    >
      <div className="ht-talk" aria-live="polite">
        <Thread app="chat">
          {/* never changes: what was said stays, and new words come after it */}
          {talk.map(({ mine, says }, i) => (
            <Bubble key={i} from={mine ? "me" : "them"}>
              {says}
            </Bubble>
          ))}
        </Thread>
        <dl className="ht-rules" data-on={rules || undefined} aria-hidden={!rules}>
          <div>
            <dt>Look at the shop</dt>
            <dd data-yes="">Yes</dd>
          </div>
          <div>
            <dt>Change the shop</dt>
            <dd>No</dd>
          </div>
        </dl>
      </div>
    </Tale>
  );
}
