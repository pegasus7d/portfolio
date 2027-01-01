"use client";

import { useEffect, useState } from "react";

function createTimer() {
  let id: ReturnType<typeof setInterval> | undefined;
  const stop = () => clearInterval(id);
  /** Calls `tick` every `ms` until someone calls stop. Starting again replaces the timer before it. */
  const start = (ms: number, tick: () => void) => {
    stop();
    id = setInterval(tick, ms);
  };
  return { start, stop };
}

/** One repeating timer, for a press or for an effect. It stops by itself when the part leaves the page. */
export function useTimer() {
  const [timer] = useState(createTimer);
  useEffect(() => timer.stop, [timer]);
  return timer;
}
