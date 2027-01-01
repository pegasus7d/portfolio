import { holds } from "@/lib/invariant";
import { gently, scrollPageBy } from "@/lib/scroll";
import type { Tour } from "./tours";

const wait = (ms: number) =>
  new Promise<void>((done) => {
    setTimeout(done, ms);
  });

/**
 * Moves the page just enough to show these things together, below the caption. If they do not
 * all fit, the first one wins.
 */
async function reveal(things: (HTMLElement | null | undefined)[]) {
  const top = 164,
    bottom = window.innerHeight - 24;
  const [first, ...rest] = things
    .filter((t): t is HTMLElement => Boolean(t && t.offsetHeight > 0))
    .map((t) => t.getBoundingClientRect());
  if (!first) return;
  let from = first.top,
    to = first.bottom;
  for (const b of rest) {
    const a = Math.min(from, b.top),
      z = Math.max(to, b.bottom);
    if (z - a <= bottom - top) {
      from = a;
      to = z;
    }
  }
  const move = to - from > bottom - top || from < top ? from - top : to > bottom ? to - bottom : 0;
  if (Math.abs(move) < 8) return;
  scrollPageBy(move, gently());
  await wait(Math.min(900, 420 + Math.abs(move) * 0.6));
}

/** What a step brings: in a story also the button that comes next, which stands at its lower end */
const resultOf = (root: HTMLElement, tour: Tour) => [
  root.querySelector<HTMLElement>(".tale-keys"),
  root.querySelector<HTMLElement>(tour.shows),
];
/** At the end. The last caption says more than the others and takes more room, so call it once that one is on the page. */
export const showEnd = (root: HTMLElement, tour: Tour) => reveal(resultOf(root, tour));

interface Stage {
  root: HTMLElement;
  hand: HTMLElement;
  tour: Tour;
  onMoment: (i: number | "end") => void;
  signal: AbortSignal;
}

/**
 * Plays a tour on a real demo: a hand goes to each button, presses it, and waits while the
 * visitor reads. Resolves true when it got to the end, false when it was stopped or got lost.
 */
export async function playTour({ root, hand, tour, onMoment, signal }: Stage) {
  // Asked again after every wait: the visitor can stop it in the meantime
  const stopped = () => signal.aborted;
  await wait(700);
  for (const [i, { press, look }] of tour.moments.entries()) {
    if (stopped()) return false;
    onMoment(i);
    const find = () =>
      [...root.querySelectorAll<HTMLElement>("button:not(.gd-play)")].find(
        (b) => !b.matches(":disabled, [aria-disabled=true]") && b.textContent.trim().startsWith(press),
      );
    // Wait until the button is there and ready, as a person would
    let target = find();
    for (let k = 0; !target && k < 220; k++) {
      await wait(100);
      if (stopped()) return false;
      target = find();
    }
    if (!target) {
      holds(
        false,
        `"Play it for me" got stuck: no button starts with "${press}" at step ${i + 1} for ${tour.shows}. Fix the step in components/demos/tours.ts.`,
      );
      return false;
    }
    const button = target;
    const point = () => {
      const to = button.getBoundingClientRect(),
        base = root.getBoundingClientRect();
      hand.style.transform = `translate(${to.left - base.left + Math.min(to.width / 2, 72)}px, ${to.top - base.top + to.height / 2}px)`;
    };
    await reveal([button, ...resultOf(root, tour)]);
    point();
    await wait(900);
    if (stopped()) return false;
    hand.dataset.press = "";
    await wait(140);
    delete hand.dataset.press;
    if (stopped()) return false;
    button.click();
    // Some results only appear, or grow, once the button was pressed
    await wait(260);
    await reveal(resultOf(root, tour));
    await wait(look);
  }
  if (stopped()) return false;
  onMoment("end");
  return true;
}
