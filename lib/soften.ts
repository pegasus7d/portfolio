import { share } from "./smooth";

/** Quick at first and slow at the end: gone is the way that is done, 0 to 1. For something that comes in. */
export const comeIn = (t: number) => 1 - (1 - t) ** 4;
/** The same, but much quicker at first. For something that follows the reader. */
export const catchUp = (t: number) => {
  const left = 1 - t;
  return 1 - (2 ** (-10 * t) * left + left ** 6 * t);
};

/** Nothing moved before, so the first step counts as one frame of a usual screen, in milliseconds */
const FRAME = 1000 / 60;

/**
 * Moves one number to its goal in a fixed time, and hands it to `draw` on every frame until it is there. It can get a new goal
 * at any moment, as on every step of a scroll: then it sets off again from where it is.
 */
export function soften(seconds: number, curve: (t: number) => number, draw: (now: number) => void) {
  let now = 0,
    from = 0,
    goal = 0,
    frame = 0;
  /** When the last frame was drawn, and when this way began. Both are empty while it stands still. */
  let last: number | undefined, began: number | undefined;
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = began = undefined;
  };
  const tick = (time: number) => {
    began ??= time - FRAME;
    last = time;
    const t = share((time - began) / 1000 / seconds);
    now = from + (goal - from) * curve(t);
    if (t === 1) stop();
    else frame = requestAnimationFrame(tick);
    draw(now);
  };
  return {
    to(place: number) {
      // The same wish again must not begin the way again
      if (place === goal) return;
      from = now;
      goal = place;
      began = last;
      frame ||= requestAnimationFrame(tick);
    },
    /** There at once, without a way */
    at(place: number) {
      stop();
      now = from = goal = place;
      draw(now);
    },
    stop,
  };
}
