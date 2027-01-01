"use client";

import { useState } from "react";
import type { ComponentType } from "react";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { GuidedFor } from "./Guided";
import "./demos.css";
import "./loop.css";
import "./more.css";

const MOVES: Filled<string> = [
  "Think",
  "Search",
  "Try a tool",
  "Think again",
  "Read the result",
  "Change its mind",
  "Try again",
];
const PLAN = ["Read the sentence", "Write the plan", "You say yes", "Run the steps"];

/** Run the same task a few times: one path wanders, the other never changes. */
function LoopOrPlan() {
  const [runs, setRuns] = useState<string[][]>([
    ["Think", "Search", "Think again", "Try a tool", "Change its mind", "Try again"],
  ]);
  const go = () => {
    const length = 4 + Math.floor(Math.random() * 6);
    setRuns((all) =>
      [Array.from({ length }, () => itemAt(MOVES, Math.floor(Math.random() * MOVES.length))), ...all].slice(0, 3),
    );
  };
  return (
    <div className="demo">
      <div className="demo-bar">
        <p className="demo-hint">Run the same task a few times.</p>
        <p className="demo-count">
          {runs.length ? `Last ${runs.length} ${runs.length === 1 ? "run" : "runs"}` : "Not run yet"}
        </p>
      </div>
      <div className="lp">
        {[
          {
            name: "Agent loop",
            rows: runs,
            say:
              runs.length > 1
                ? `${[...new Set(runs.map((r) => r.length))].join(", then ")} steps. A new path each time.`
                : "It decides as it goes.",
          },
          {
            name: "IntentFlow",
            rows: runs.map(() => PLAN),
            say: runs.length > 1 ? "4 steps, every time." : "It plans once, then runs the plan.",
          },
        ].map((side) => (
          <section key={side.name}>
            <h2>{side.name}</h2>
            <p>{side.say}</p>
            {side.rows.map((row, r) => (
              <ol key={`${runs.length}-${r}-${row.length}`}>
                {row.map((m, i) => (
                  // never changes: the steps of a run that is over
                  <li key={i} style={{ "--i": r ? 0 : i }} data-plan={side.name === "IntentFlow" || undefined}>
                    {m}
                  </li>
                ))}
              </ol>
            ))}
          </section>
        ))}
      </div>
      <button type="button" className="btn-primary" onClick={go}>
        {runs.length ? "Run both again" : "Run both"}
      </button>
    </div>
  );
}

const NAMES = ["OpenAI", "Claude", "Azure", "DeepSeek", "Gemini", "A sixth one"];
/** Fold five copies of the same questions into one, then see what a new provider costs. */
function MergeFiles() {
  const [merged, setMerged] = useState(false);
  const [six, setSix] = useState(false);
  const rows = six ? 6 : 5;
  return (
    <div className="demo">
      <div className="demo-bar">
        <p className="demo-hint">
          {merged
            ? "One shared set. Every AI company gets the same questions."
            : "Every AI company had its own copy of the same questions."}
        </p>
        <p className="demo-count">{merged ? 11 : rows * 11} question files</p>
      </div>
      <div className="mf" data-merged={merged || undefined} role="img" aria-label={`${merged ? 11 : rows * 11} files`}>
        {NAMES.slice(0, rows).map((name, r) => (
          <div key={name} style={{ "--r": r }}>
            <span>{name}</span>
            <p>
              {Array.from({ length: 11 }, (_, i) => (
                <i key={i} style={{ "--h": i * 33, "--i": i }} />
              ))}
            </p>
          </div>
        ))}
      </div>
      <div className="ck-ideas">
        <button type="button" className="btn-primary" onClick={() => setMerged(!merged)}>
          {merged ? "Undo" : "Merge the copies"}
        </button>
        <button type="button" className="btn-secondary" onClick={() => setSix(!six)}>
          {six ? "Remove the sixth company" : "Add a sixth company"}
        </button>
      </div>
      <p className="demo-foot" aria-live="polite">
        {six
          ? merged
            ? "A sixth company costs one small settings file."
            : "A sixth company costs 11 more files."
          : "Try adding a company, before and after merging."}
      </p>
    </div>
  );
}

const POSTS: Partial<Record<string, ComponentType>> = {
  "building-intentflow": LoopOrPlan,
  "ask-cimba-test-infra": MergeFiles,
};
/** Something the visitor can use, for the posts that have one */
export default function PostDemo({ slug }: { slug: string }) {
  return <GuidedFor slug={slug} demos={POSTS} />;
}
