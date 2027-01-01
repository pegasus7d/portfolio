"use client";

import { useRef, useState } from "react";
import { useTimer } from "@/hooks/useTimer";
import type { Filled } from "@/lib/list";
import { wantsCalm } from "@/lib/motion";

/** What a story can do while it is told */
export interface Telling<Scene> {
  /** Changes what can be seen */
  show: (change: Partial<Scene>) => void;
  /** Lets the visitor look. Without movement there is nothing to wait for. */
  wait: (ms: number) => Promise<void>;
  /** Leaves words on the screen that are about to go. Without movement too: then it is the only time there is to read them. */
  read: (ms: number) => Promise<void>;
  /** Puts these words on the buttons, and waits for a press. Gives back which one it was. */
  ask: (...words: Filled<string>) => Promise<number>;
}
export interface Story<Scene> {
  scene: Scene;
  keys: Filled<string>;
  busy: boolean;
  press: (which: number) => void;
}

/** Two short sentences, read slowly */
const CALM_READING = 4000;

/**
 * A small story that is told from top to bottom and stops at each button. It begins with the first press, and its last button begins it
 * again. A story that leaves the page just stays where it is: the timer is gone, so nothing wakes it any more.
 */
export function useStory<Scene extends object>(
  begin: Scene,
  first: Filled<string>,
  tell: (story: Telling<Scene>, pressed: number) => Promise<void>,
): Story<Scene> {
  const [scene, setScene] = useState(begin);
  const [keys, setKeys] = useState(first);
  const [busy, setBusy] = useState(false);
  const timer = useTimer();
  const goOn = useRef<(which: number) => void>(undefined);

  const ask = (...words: Filled<string>) =>
    new Promise<number>((pressed) => {
      setKeys(words);
      setBusy(false);
      goOn.current = pressed;
    });
  const after = (ms: number) =>
    new Promise<void>((done) => {
      timer.once(ms, done);
    });
  const whole = async (pressed: number) => {
    await tell(
      {
        show: (change) => setScene((now) => ({ ...now, ...change })),
        wait: (ms) => after(wantsCalm() ? 0 : ms),
        read: (ms) => after(wantsCalm() ? CALM_READING : ms),
        ask,
      },
      pressed,
    );
    await ask("Start again");
    goOn.current = undefined;
    setScene(begin);
    setKeys(first);
    setBusy(false);
  };
  const press = (which: number) => {
    setBusy(true);
    if (goOn.current) goOn.current(which);
    else void whole(which);
  };
  return { scene, keys, busy, press };
}
