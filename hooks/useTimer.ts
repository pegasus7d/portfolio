"use client";

import { useEffect, useState } from "react";

function createTimer() {
  let halt = () => {};
  const stop = () => halt();
  /** Calls `tick` every `ms` until someone calls stop. Starting again replaces the timer before it. */
  const start = (ms: number, tick: () => void) => {
    stop();
    const id = setInterval(tick, ms);
    halt = () => clearInterval(id);
  };
  /** Calls `then` once, after `ms`. It replaces the timer before it as well. */
  const once = (ms: number, then: () => void) => {
    stop();
    const id = setTimeout(then, ms);
    halt = () => clearTimeout(id);
  };
  return { start, once, stop };
}

/** One timer, for a press or for an effect: `start` repeats, `once` waits. It stops by itself when the part leaves the page. */
export function useTimer() {
  const [timer] = useState(createTimer);
  useEffect(() => timer.stop, [timer]);
  return timer;
}
