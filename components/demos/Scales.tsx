"use client";

import type { ReactNode } from "react";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import Tale, { Says } from "./Tale";
import { useStory } from "./useStory";
import type { Telling } from "./useStory";
import "./scales.css";

const EXPECTED = "$48,200";
/** The same question, asked three times. `why` is what the second AI says about a good answer. */
const ANSWERS: Filled<{ says: string; right: boolean; why: ReactNode }> = [
  {
    says: "About 48.2 thousand dollars.",
    right: true,
    why: (
      <>
        <b>Other words, same meaning.</b> A test that compares letters would have thrown it away.
      </>
    ),
  },
  { says: "Great news! $84,200, your best March ever!", right: false, why: "" },
  {
    says: `You made ${EXPECTED} in March.`,
    right: true,
    why: (
      <>
        <b>Right, and easy to see.</b> It is not this one.
      </>
    ),
  },
];
const PLACES: Filled<string> = ["The first", "The second", "The third"];

interface Scene {
  says: ReactNode;
  /** The answer on the scales */
  pan: string;
  /** Empty scales swing to one side and back: they are weighing */
  tilt: "level" | "swings" | "wrong";
  verdict: "" | "Means the same" | "Far too much";
  marks: Partial<Record<number, "right" | "wrong">>;
  /** The wrong answer was asked again */
  again: boolean;
}
const BEGIN: Scene = {
  says: "Three answers, and one of them is wrong. Which one do you trust the least?",
  pan: "",
  tilt: "level",
  verdict: "",
  marks: {},
  again: false,
};

async function tell({ show, wait, read, ask }: Telling<Scene>, first: number) {
  let marks: Scene["marks"] = {};
  const weigh = async (i: number, says: string, right: boolean) => {
    show({ pan: says, tilt: "swings", verdict: "", says: "A second AI compares what they mean." });
    await read(900);
    show({ tilt: right ? "level" : "wrong" });
    await wait(800);
    marks = { ...marks, [i]: right ? "right" : "wrong" };
    show({ verdict: right ? "Means the same" : "Far too much", marks });
  };
  let left = [0, 1, 2],
    pressed = first;
  for (;;) {
    const i = left[pressed] ?? 0,
      answer = itemAt(ANSWERS, i);
    await weigh(i, answer.says, answer.right);
    if (!answer.right) {
      // Every answer is judged, also the ones that nobody weighed by hand
      marks = { 0: "right", 1: "wrong", 2: "right" };
      show({ marks });
      break;
    }
    left = left.filter((k) => k !== i);
    show({ says: answer.why });
    const [a = 0, b = 0] = left;
    pressed = await ask(itemAt(PLACES, a), itemAt(PLACES, b));
  }
  show({
    says: (
      <>
        <b>Caught.</b> Two digits changed places, and it sounded so sure of itself. The other two passed.
      </>
    ),
  });
  await ask("Ask only this one again");
  show({ again: true });
  await weigh(1, `You made ${EXPECTED} in March.`, true);
  show({
    says: (
      <>
        <b>Right this time.</b> Good morning, baker.
      </>
    ),
  });
}

/** Tonight an AI takes a test, so that a baker gets the right number tomorrow. Meaning is weighed, not letters. */
export default function Scales() {
  const story = useStory(BEGIN, PLACES, tell);
  const { says, pan, tilt, verdict, marks, again } = story.scene;
  return (
    <Tale
      who="Tomorrow a baker will ask her AI what she earned in March. Tonight it has to pass a test."
      foot="A made-up question with made-up answers."
      title="Test run"
      bar={<span className="sc-when">Tonight</span>}
      story={story}
      picture={
        <div className="sc-scales" data-tilt={tilt}>
          <div className="sc-pole" />
          <div className="sc-foot" />
          <div className="sc-beam" />
          {[
            { side: "left", label: "The right answer", words: EXPECTED },
            { side: "right", label: "The AI says", words: pan },
          ].map(({ side, label, words }) => (
            <div key={side} className="sc-pan" data-side={side} data-verdict={side === "right" ? verdict : undefined}>
              <svg viewBox="0 0 150 86" aria-hidden="true">
                <path d="M75 4L8 84M75 4l67 80" />
                <circle cx="75" cy="5" r="5" />
              </svg>
              <p>
                <span>{label}</span>
                {words || "…"}
              </p>
            </div>
          ))}
          <p className="sc-verdict" data-on={verdict || undefined}>
            {verdict}
          </p>
        </div>
      }
    >
      <p className="sc-question">
        <span>Question</span>
        What did I earn in March?
      </p>
      <ol className="sc-answers">
        {ANSWERS.map((answer, i) => (
          <li key={answer.says} data-mark={marks[i]}>
            {again && !answer.right ? `You made ${EXPECTED} in March.` : answer.says}
            <span>{marks[i] === "right" ? "Passed" : marks[i] === "wrong" ? "Failed" : ""}</span>
          </li>
        ))}
      </ol>
      <Says>{says}</Says>
    </Tale>
  );
}
