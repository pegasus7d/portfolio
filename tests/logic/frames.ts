import { afterEach, beforeEach } from "bun:test";

/** A browser's frames for a quick test: time stands still until the test lets it pass. Call it once at the top of the file. */
export function stoppedClock() {
  const real = { ask: globalThis.requestAnimationFrame, off: globalThis.cancelAnimationFrame },
    clock = performance.now.bind(performance);
  let now = 0,
    waiting: FrameRequestCallback | undefined;
  beforeEach(() => {
    now = 0;
    waiting = undefined;
    performance.now = () => now;
    Object.assign(globalThis, {
      requestAnimationFrame: (then: FrameRequestCallback) => {
        waiting = then;
        return 1;
      },
      cancelAnimationFrame: () => {
        waiting = undefined;
      },
    });
  });
  afterEach(() => {
    Object.assign(globalThis, { requestAnimationFrame: real.ask, cancelAnimationFrame: real.off });
    performance.now = clock;
  });
  return {
    /** Lets time pass, frame by frame */
    pass(ms: number, step = 1) {
      // Counted, because small parts of a second do not add up to a whole one
      const from = now,
        frames = Math.round(ms / step);
      for (let i = 1; i <= frames; i++) {
        now = from + i * step;
        const then = waiting;
        waiting = undefined;
        then?.(now);
      }
    },
    now: () => now,
    /** Is somebody still asking for the next frame? */
    moving: () => waiting !== undefined,
  };
}
