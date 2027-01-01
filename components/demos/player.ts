import { holds } from "@/lib/invariant";
import { gently, scrollPageBy } from "@/lib/scroll";
import type { Tour } from "./tours";

/** The hour the week demo is about, as a share of its slider */
const TROUBLE = 43 / 83;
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

/** Setting a slider from code only reaches React when the browser's own setter is used */
function slideTo(input: HTMLInputElement, value: number) {
  Reflect.set(HTMLInputElement.prototype, "value", String(value), input);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

interface Stage {
  root: HTMLElement;
  hand: HTMLElement;
  tour: Tour;
  onMoment: (i: number) => void;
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
  for (const [i, { press = "", slide, look, shows = tour.shows }] of tour.moments.entries()) {
    if (stopped()) return false;
    onMoment(i);
    const sliding = slide !== undefined,
      any = press === "@edit";
    const find = () =>
      [
        ...root.querySelectorAll<HTMLElement>(
          sliding ? "input[type=range]" : any ? ".ck-ideas button" : "button:not(.gd-play)",
        ),
      ].find(
        (b) =>
          !b.matches(":disabled, [aria-disabled=true]") && (sliding || any || b.textContent.trim().startsWith(press)),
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
        `"Play it for me" got stuck: ${press ? `no button starts with "${press}"` : "there is no slider"} at step ${i + 1} for ${tour.shows}. Fix the step in components/demos/tours.ts.`,
      );
      return false;
    }
    const button = target,
      input = button instanceof HTMLInputElement ? button : null;
    const point = () => {
      const to = button.getBoundingClientRect(),
        base = root.getBoundingClientRect();
      const x = input ? (Number(input.value) / Number(input.max)) * to.width : Math.min(to.width / 2, 72);
      hand.style.transform = `translate(${to.left - base.left + x}px, ${to.top - base.top + to.height / 2}px)`;
    };
    await reveal([button, root.querySelector<HTMLElement>(shows)]);
    point();
    await wait(900);
    if (stopped()) return false;
    hand.dataset.press = "";
    if (input && sliding) {
      const goal = Math.round((slide < 0 ? TROUBLE : slide) * Number(input.max));
      while (Number(input.value) !== goal) {
        slideTo(input, Number(input.value) + Math.sign(goal - Number(input.value)));
        point();
        await wait(36);
        if (stopped()) break;
      }
      delete hand.dataset.press;
    } else {
      await wait(140);
      delete hand.dataset.press;
      if (stopped()) return false;
      button.click();
      // Some results only appear, or grow, once the button was pressed
      await wait(260);
      await reveal([root.querySelector<HTMLElement>(shows)]);
    }
    await wait(look);
  }
  return !stopped();
}
