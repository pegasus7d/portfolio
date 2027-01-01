import { useState } from "react";
import { useTimer } from "./useTimer";

/**
 * A picture that plays in steps, from 0 to `last`, one every `ms`. It stands at the end until `play` is called, so without movement
 * the result is there.
 */
export function useSteps(last: number, ms: number) {
  const [at, setAt] = useState(last);
  const timer = useTimer();
  const play = () => {
    setAt(0);
    let n = 0;
    timer.start(ms, () => {
      setAt(++n);
      if (n === last) timer.stop();
    });
  };
  return { at, play, stop: timer.stop };
}
