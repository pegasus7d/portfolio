"use client";

import { useState } from "react";
import Choices from "@/components/ui/Choices";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { useTimer } from "@/hooks/useTimer";
import "./demos.css";
import "./more.css";

const SKILLS: Filled<{ name: string; who: string; does: string; lines: string[] }> = [
  {
    name: "Ask the product",
    who: "For the team",
    does: "Asks our AI a question on the test site, without opening it.",
    lines: [
      '> ask "What sold best last week?"',
      "Signing in to the test site",
      "Sending the question",
      "Candles sold best, with 48 orders.",
      "Ask a follow-up, or attach a file",
    ],
  },
  {
    name: "Ship a change",
    who: "For the team",
    does: "Branch, commit, push and pull request, in one go.",
    lines: [
      '> git "fix the export button"',
      "New branch: fix-export-button",
      "Commit: Fix the export button",
      "Pushed",
      "Pull request opened, ready to review",
    ],
  },
  {
    name: "Fast restart",
    who: "Started by a teammate, made faster by me",
    does: "Builds once and starts every service together.",
    lines: [
      "> restart services",
      "Building once, for all of them",
      "Starting everything together",
      "Ready in about 50 seconds. It used to take 121.",
    ],
  },
  {
    name: "Double-check a review",
    who: "For me",
    does: "One pass finds problems. A second tries to prove them wrong.",
    lines: [
      "> review this pull request",
      "First pass: 6 possible problems",
      "Second pass: trying to disprove each one",
      "4 were false alarms",
      "2 real problems reported",
    ],
  },
  {
    name: "Fix until it works",
    who: "For me",
    does: "Runs a long question, fixes the first thing that fails, and repeats.",
    lines: [
      "> debug loop",
      "Try 1: step 3 failed. Fixing it",
      "Try 2: step 5 failed. Fixing it",
      "Try 3: every step passed",
    ],
  },
  {
    name: "Write my standup",
    who: "For me",
    does: "Reads my messages and commits, and writes the daily update.",
    lines: [
      "> standup",
      "Reading yesterday's messages and commits",
      "Yesterday: finished the export fix",
      "Today: start on faster search",
      "Nothing is blocking me",
    ],
  },
];

/** Run the Claude Code skills I wrote. Sample output, real purpose. */
export default function ClaudeSkills() {
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(1);
  const timer = useTimer();
  const skill = itemAt(SKILLS, at);
  const run = (i: number) => {
    const { lines } = itemAt(SKILLS, i);
    setAt(i);
    setShown(1);
    let n = 1;
    timer.start(620, () => {
      setShown(++n);
      if (n >= lines.length) timer.stop();
    });
  };
  return (
    <div className="demo">
      <div className="demo-bar">
        <p className="demo-hint">Pick a skill and watch it work.</p>
        <p className="demo-count">{skill.who}</p>
      </div>
      <div className="cs">
        <Choices
          className="cs-list"
          label="Claude Code skills"
          names={SKILLS.map((s) => s.name)}
          at={at}
          onPick={run}
        />
        <div className="cs-screen">
          <p>{skill.does}</p>
          <ol aria-live="polite" key={at}>
            {skill.lines.slice(0, shown).map((line, i) => (
              <li key={line} data-kind={i === 0 ? "ask" : i === skill.lines.length - 1 ? "end" : undefined}>
                {line}
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="btn-secondary"
            disabled={shown > 1 && shown < skill.lines.length}
            onClick={() => run(at)}
          >
            {shown > 1 ? "Run again" : "Run it"}
          </button>
        </div>
      </div>
      <p className="demo-foot">
        A skill is a saved set of instructions that Claude Code follows for a repeated job. The output here is made up.
      </p>
    </div>
  );
}
