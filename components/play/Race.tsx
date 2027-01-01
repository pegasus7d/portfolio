"use client";

import { useState } from "react";
import Choices from "@/components/ui/Choices";
import { useAuto } from "@/hooks/useAuto";
import { useTimer } from "@/hooks/useTimer";
import { FACTS } from "@/lib/facts";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import "./jobs.css";
import "./race.css";

/** Made-up people to look for */
const PEOPLE: Filled<string> = ["Asha", "Leo", "Mina"];
/** A fifth of a second is over before anybody has looked, so the race is this many times slower */
const SLOWER = 20;
const NEW = FACTS.lookupAfter,
  OLD = FACTS.lookupBefore;

/**
 * One search, done the new way and the old way at the same moment. The new answer is there while the old one is still on its
 * way: it had to call at one more place. Without movement both are there, and the words say which was first.
 */
export default function Race({ auto }: { auto: boolean }) {
  const [who, setWho] = useState(0);
  const [there, setThere] = useState<"none" | "new" | "both">("both");
  /** Goes up with every search, so the dots set off again */
  const [round, setRound] = useState(0);
  const timer = useTimer();
  const search = (i: number) => {
    setWho(i);
    setRound((n) => n + 1);
    setThere("none");
    timer.once(NEW * SLOWER, () => {
      setThere("new");
      timer.once((OLD - NEW) * SLOWER, () => setThere("both"));
    });
  };
  useAuto(auto, () => {
    search(0);
    return timer.stop;
  });
  const name = itemAt(PEOPLE, who);
  const lanes = [
    { id: "new", label: "Now", ms: NEW, found: there !== "none", first: true },
    { id: "old", label: "Before", ms: OLD, found: there === "both", first: false },
  ];
  return (
    <div className="jb race">
      <p className="jb-say">Look someone up. It runs {SLOWER} times slower, or nobody could see it.</p>
      <Choices className="race-names" label="Look someone up" names={PEOPLE} at={who} onPick={search} />
      <div aria-hidden="true">
        {lanes.map(({ id, label, ms, found, first }) => (
          <div key={id} className="race-lane" data-lane={id} data-found={found || undefined}>
            <span>{label}</span>
            <p>
              {!first && <small>one more stop</small>}
              <i key={round} style={{ "--race": `${ms * SLOWER}ms` }} />
            </p>
            <div>
              <b />
              {found ? (
                <span>
                  {name}
                  <br />
                  {first ? "Found" : `${OLD - NEW} ms later`}
                </span>
              ) : (
                <span>Still looking</span>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {there === "both" && round > 0 ? `${name} is found, ${OLD - NEW} ms sooner than before.` : ""}
      </p>
      <p className="jb-say race-say">
        <b>
          {NEW} ms instead of {OLD} ms
        </b>{" "}
        for the slowest 1 search in 100.
      </p>
    </div>
  );
}
