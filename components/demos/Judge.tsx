"use client";

import { useRef, useState } from "react";
import BusyButton from "@/components/ui/BusyButton";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { useTimer } from "@/hooks/useTimer";
import "./demos.css";
import "./more.css";

type Verdict = "pass" | "warn" | "fail";
const LABEL: Record<Verdict, string> = { pass: "Passed", warn: "Warned", fail: "Failed" };
const ROUNDS: Filled<{ ask: string; expected: string; answer: string; verdict: Verdict; why: string }> = [
  {
    ask: "What was our revenue in March?",
    expected: "$48,200",
    answer: "March revenue came to about 48.2 thousand dollars.",
    verdict: "pass",
    why: "Same number, different words. A word-for-word test would have failed this.",
  },
  {
    ask: "Which region grew fastest? Leave out returns.",
    expected: "West, up 18%, with returns removed",
    answer: "West grew fastest, up 18%. Returns are included in this figure.",
    verdict: "warn",
    why: "The answer is right, but one of the steps was skipped. Worth a look, not a failure.",
  },
  {
    ask: "How many customers left in the second quarter?",
    expected: "42",
    answer: "Great question! Only 12 customers left in the second quarter.",
    verdict: "fail",
    why: "It sounds sure of itself, and it is wrong.",
  },
];

const TOTAL = 45;
const BATCH = 10;
const ODD: Record<number, Verdict> = { 6: "warn", 13: "fail", 21: "warn", 28: "warn", 34: "fail", 41: "warn" };
const result = (i: number): Verdict => ODD[i] ?? "pass";

/** The visitor marks three answers, then watches the AI judge do a whole suite. */
export default function Judge() {
  const [round, setRound] = useState(0);
  const [mark, setMark] = useState<Verdict | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(0);
  const [rerun, setRerun] = useState(false);
  const timer = useTimer();
  const root = useRef<HTMLDivElement>(null);
  /** The button that was pressed goes away. The keyboard goes on from the demo, so Tab leads to what comes next. */
  const hold = () => root.current?.focus({ preventScroll: true });

  const suite = round >= ROUNDS.length;
  const now = itemAt(ROUNDS, round);

  const choose = (v: Verdict) => {
    setMark(v);
    if (v === now.verdict) setScore(score + 1);
  };
  const next = () => {
    hold();
    setMark(null);
    setRound(round + 1);
    if (round + 1 < ROUNDS.length) return;
    // Five batches side by side, so each tick finishes one test in every batch
    let tick = 0;
    timer.start(260, () => {
      setDone(++tick);
      if (tick >= BATCH) timer.stop();
    });
  };
  const again = () => {
    hold();
    timer.stop();
    setRound(0);
    setMark(null);
    setScore(0);
    setDone(0);
    setRerun(false);
  };

  const seen = Array.from({ length: TOTAL }, (_, i) => i % BATCH < done);
  const verdictOf = (i: number): Verdict => (rerun && result(i) === "fail" ? "pass" : result(i));
  const tally = (v: Verdict) => seen.filter((s, i) => s && verdictOf(i) === v).length;

  return (
    <div className="demo" ref={root} tabIndex={-1}>
      <div className="demo-bar">
        <p className="demo-hint">
          {suite
            ? `You agreed with the judge on ${score} of ${ROUNDS.length}. Now it marks all ${TOTAL}.`
            : "You be the judge. Is the AI's answer right?"}
        </p>
        <p className="demo-count">{suite ? "Full run" : `${round + 1} of ${ROUNDS.length}`}</p>
      </div>

      {!suite ? (
        <div className="jd" key={round}>
          <p className="jd-ask">{now.ask}</p>
          <div className="jd-pair">
            <div>
              <span>Expected</span>
              <p>{now.expected}</p>
            </div>
            <div>
              <span>The AI said</span>
              <p>{now.answer}</p>
            </div>
          </div>
          <div className="jd-marks" role="group" aria-label="Your verdict">
            {(["pass", "warn", "fail"] as const).map((v) => (
              // own look: a green, a yellow and a red mark
              <BusyButton
                key={v}
                data-v={v}
                aria-pressed={mark === v}
                data-right={(mark !== null && now.verdict === v) || undefined}
                busy={mark !== null}
                onClick={() => choose(v)}
              >
                {v === "pass" ? "Right" : v === "warn" ? "Mostly right" : "Wrong"}
              </BusyButton>
            ))}
          </div>
          <div className="jd-why" aria-live="polite" data-on={mark ? true : undefined}>
            {mark && (
              <>
                <p>
                  <b data-v={now.verdict}>Judge: {LABEL[now.verdict]}</b> {now.why}
                </p>
                <button type="button" className="btn-secondary" onClick={next}>
                  {round + 1 < ROUNDS.length ? "Next answer" : "Run the full suite"}
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="jd">
          <div className="jd-batches" aria-hidden="true">
            {Array.from({ length: Math.ceil(TOTAL / BATCH) }, (_, b) => (
              <div key={b}>
                <span>Batch {b + 1}</span>
                <div>
                  {Array.from({ length: Math.min(BATCH, TOTAL - b * BATCH) }, (_, k) => {
                    const i = b * BATCH + k;
                    return <i key={i} data-v={seen[i] ? verdictOf(i) : undefined} />;
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="sk-msg" data-on={done >= BATCH || undefined}>
            <i aria-hidden="true">T</i>
            <div>
              <p>
                <b>Test runner</b> <span>APP</span> <time>9:41</time>
              </p>
              <p>
                {done < BATCH
                  ? "Running 45 questions…"
                  : rerun
                    ? "Ran the 2 failed questions again. Both passed."
                    : "Finished 45 questions. 2 failed:"}
              </p>
              {done >= BATCH && !rerun && (
                <ul>
                  <li>Which stores lost money in May?</li>
                  <li>Split revenue by new and returning customers</li>
                </ul>
              )}
            </div>
          </div>
          <dl className="jd-tally" aria-live="polite">
            {(["pass", "warn", "fail"] as const).map((v) => (
              <div key={v} data-v={v}>
                <dd>{tally(v)}</dd>
                <dt>{LABEL[v]}</dt>
              </div>
            ))}
          </dl>
          <div className="jd-end" data-on={done >= BATCH || undefined}>
            <BusyButton className="btn-primary" busy={done < BATCH || rerun} onClick={() => setRerun(true)}>
              {rerun ? "Both passed this time" : "Run only the failed ones"}
            </BusyButton>
            <BusyButton className="btn-secondary" busy={done < BATCH} onClick={again}>
              Start again
            </BusyButton>
          </div>
        </div>
      )}
      <p className="demo-foot">Sample questions and sample results, not Cimba&apos;s.</p>
    </div>
  );
}
