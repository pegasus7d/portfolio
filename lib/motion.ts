/** What a visitor set on their device who wants less motion */
export const CALM = "(prefers-reduced-motion: reduce)";

/**
 * True when this visitor asked their device for less motion. For handlers and effects; while rendering, use useReducedMotion().
 * OneWorld.tsx writes the text of this function into the page, so it may not use anything from outside, not even CALM.
 */
export const wantsCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Runs something that moves only while motion is allowed. `build` gives back the way to undo it, for when that changes or the
 * part goes. It asks before anything is hidden, so content can never be left invisible. For gsap: whenMotionAllowed in lib/gsap.ts.
 */
export function whileMotionIsFine(build: () => () => void) {
  const calm = window.matchMedia(CALM);
  let undo: (() => void) | undefined;
  const ask = () => {
    if (!calm.matches) undo ??= build();
    else {
      undo?.();
      undo = undefined;
    }
  };
  ask();
  calm.addEventListener("change", ask);
  return () => {
    calm.removeEventListener("change", ask);
    undo?.();
  };
}
