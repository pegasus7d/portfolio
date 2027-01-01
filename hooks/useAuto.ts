import { useEffect, useEffectEvent } from "react";
import { useTimer } from "./useTimer";

/** Starts a demo a moment after it comes on show, once `auto` is true. `start` may give back the way to stop it. */
export function useAuto(auto: boolean, start: () => void | (() => void)) {
  const run = useEffectEvent(start);
  const timer = useTimer();
  useEffect(() => {
    if (!auto) return;
    let stop: void | (() => void);
    timer.once(700, () => {
      stop = run();
    });
    return () => {
      timer.stop();
      stop?.();
    };
  }, [auto, timer]);
}
