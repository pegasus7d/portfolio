"use client";

import { useRef, useState } from "react";
import BusyButton from "@/components/ui/BusyButton";
import Choices from "@/components/ui/Choices";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import { useTimer } from "@/hooks/useTimer";
import "./demos.css";

interface Step {
  id: string;
  col: number;
  row: number;
  title: string;
  tool: string;
  words: string;
  after: string[];
  result: string;
}
const PLANS: Filled<{ name: string; sentence: string; steps: Step[] }> = [
  {
    name: "Tidy a folder",
    sentence: "Sort my Downloads folder into pictures and documents then email me a summary",
    steps: [
      {
        id: "a",
        col: 0,
        row: 0,
        title: "List the files",
        tool: "list_directory",
        words: "Downloads folder",
        after: [],
        result: "46 files",
      },
      {
        id: "b",
        col: 1,
        row: -1,
        title: "Move pictures",
        tool: "file/move",
        words: "pictures",
        after: ["a"],
        result: "28 moved",
      },
      {
        id: "c",
        col: 1,
        row: 1,
        title: "Move documents",
        tool: "file/move",
        words: "documents",
        after: ["a"],
        result: "18 moved",
      },
      {
        id: "d",
        col: 2,
        row: 0,
        title: "Email the summary",
        tool: "email/send",
        words: "email me",
        after: ["b", "c"],
        result: "Sent",
      },
    ],
  },
  {
    name: "Send a report",
    sentence: "Find the March invoices and the March receipts then email both to my accountant",
    steps: [
      {
        id: "a",
        col: 0,
        row: -1,
        title: "Find invoices",
        tool: "file/search",
        words: "March invoices",
        after: [],
        result: "7 found",
      },
      {
        id: "b",
        col: 0,
        row: 1,
        title: "Find receipts",
        tool: "file/search",
        words: "March receipts",
        after: [],
        result: "12 found",
      },
      {
        id: "c",
        col: 1,
        row: 0,
        title: "Attach them",
        tool: "email/draft",
        words: "both",
        after: ["a", "b"],
        result: "19 files",
      },
      {
        id: "d",
        col: 2,
        row: 0,
        title: "Send the email",
        tool: "email/send",
        words: "my accountant",
        after: ["c"],
        result: "Sent",
      },
    ],
  },
];
type Phase = "ready" | "planning" | "asking" | "running" | "done" | "stopped";
const SAY: Record<Phase, string> = {
  ready: "Pick a sentence, then compile it.",
  planning: "The AI reads the sentence once and writes a plan.",
  asking: "Nothing has run yet. Run this plan?",
  running: "Running on your computer. No AI from here on.",
  done: "Done. Steps that didn't depend on each other ran at the same time.",
  stopped: "Stopped. No files were touched.",
};
const PRESS: Record<Phase, string> = {
  ready: "Compile",
  planning: "Compiling…",
  asking: "Run it",
  running: "Running…",
  done: "Compile again",
  stopped: "Compile again",
};

/** One sentence becomes a plan you can read, and it waits for your yes. */
export default function Compile() {
  const [which, setWhich] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [shown, setShown] = useState(0);
  const [wave, setWave] = useState(-1);
  const timer = useTimer();
  const root = useRef<HTMLDivElement>(null);
  const plan = itemAt(PLANS, which);
  const last = Math.max(...plan.steps.map((s) => s.col)),
    asking = phase === "asking";

  const count = (ms: number, until: number, each: (n: number) => void, end: () => void) => {
    let n = 0;
    timer.start(ms, () => {
      each(++n);
      if (n >= until) {
        timer.stop();
        end();
      }
    });
  };
  const pick = (i: number) => {
    timer.stop();
    setWhich(i);
    setPhase("ready");
    setShown(0);
    setWave(-1);
  };
  /** The keyboard goes to the whole demo, so that y and n work there */
  const hold = () => root.current?.focus({ preventScroll: true });
  const compile = () => {
    // Safari gives a button no keyboard when a mouse presses it
    if (!root.current?.contains(document.activeElement)) hold();
    setShown(0);
    setWave(-1);
    setPhase("planning");
    count(520, plan.steps.length, setShown, () => setPhase("asking"));
  };
  const answer = (yes: boolean) => {
    if (phase !== "asking") return;
    if (!yes) return setPhase("stopped");
    setPhase("running");
    setWave(0);
    count(900, last + 1, setWave, () => setPhase("done"));
  };

  // Light up the words each step came from
  const parts: { text: string; step?: number }[] = [];
  let rest = plan.sentence;
  plan.steps.forEach((s, i) => {
    const cut = rest.indexOf(s.words);
    if (cut < 0) return;
    if (cut) parts.push({ text: rest.slice(0, cut) });
    parts.push({ text: s.words, step: i });
    rest = rest.slice(cut + s.words.length);
  });
  if (rest) parts.push({ text: rest });

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="group"
      aria-label="Turn a sentence into a plan"
      className="demo cp"
      data-phase={phase}
      onKeyDown={(e) => {
        if (e.key === "y") answer(true);
        if (e.key === "n") answer(false);
      }}
    >
      <div className="demo-bar">
        <p className="demo-hint" aria-live="polite">
          {SAY[phase]}
        </p>
        <Choices
          className="choices-tray demo-tabs"
          label="Example sentence"
          names={PLANS.map((p) => p.name)}
          at={which}
          onPick={pick}
        />
      </div>

      <p className="cp-sentence">
        <span aria-hidden="true">&gt; </span>
        {/* never changes: within one sentence, and a new sentence starts unlit */}
        {parts.map((p, i) => (
          <span key={i} data-lit={(p.step !== undefined && p.step < shown) || undefined}>
            {p.text}
          </span>
        ))}
      </p>

      <div className="cp-plan">
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
          {plan.steps.flatMap((s, i) =>
            plan.steps
              .filter((from) => s.after.includes(from.id))
              .map((from) => {
                const x = (c: number) => ((c + 0.5) / (last + 1)) * 300,
                  y = (r: number) => 50 + r * 27;
                const mid = (x(from.col) + x(s.col)) / 2;
                return (
                  <path
                    key={from.id + s.id}
                    pathLength={1}
                    d={`M${x(from.col)} ${y(from.row)}C${mid} ${y(from.row)} ${mid} ${y(s.row)} ${x(s.col)} ${y(s.row)}`}
                    data-on={i < shown || undefined}
                    data-live={wave > from.col || undefined}
                  />
                );
              }),
          )}
        </svg>
        {plan.steps.map((s, i) => {
          const state = i >= shown ? "hidden" : wave > s.col ? "done" : wave === s.col ? "running" : "waiting";
          return (
            <div
              key={which + s.id}
              className="cp-step"
              data-state={state}
              aria-hidden={state === "hidden" || undefined}
              style={{ "--x": (s.col + 0.5) / (last + 1), "--y": 0.5 + s.row * 0.27 }}
            >
              <b>{s.title}</b>
              <span>{state === "done" ? s.result : state === "running" ? "Running…" : s.tool}</span>
            </div>
          );
        })}
      </div>

      <div className="cp-keys">
        {/* One button all the time, whatever it says: a new one would not have the keyboard */}
        <BusyButton
          className="btn-primary"
          busy={phase === "planning" || phase === "running"}
          onClick={() => (asking ? answer(true) : compile())}
        >
          {asking && <kbd>y</kbd>} {PRESS[phase]}
        </BusyButton>
        {asking && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              hold(); // this button goes away
              answer(false);
            }}
          >
            <kbd>n</kbd> Stop
          </button>
        )}
      </div>
      <p className="demo-foot">A working illustration of the idea. The real tool runs in a terminal.</p>
    </div>
  );
}
