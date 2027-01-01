/** How hard a spring pulls, and how much it is held back */
interface Feel {
  pull: number;
  brake: number;
}
/** A spring that is there after this many seconds. `bounce` says how far it goes past its place, from 0 to 1. */
export const arrivesIn = (seconds: number, bounce: number): Feel => {
  const beat = (2 * Math.PI) / (seconds * 1.2);
  return { pull: beat * beat, brake: 2 * (1 - bounce) * beat };
};

/** So near and so slow that nobody sees the last step */
const NEAR = 0.001,
  SLOW = 0.01;

/**
 * Moves a few numbers as if each hung on a spring, and hands them to `draw` on every frame until they are at rest.
 * It can be sent somewhere else at any moment: it goes on from where it is, and keeps its speed. With `from` it begins
 * there instead, standing still. This is for what gsap cannot do on its own: a goal that changes while it moves.
 */
export function spring({ pull, brake }: Feel, start: number[], draw: (now: number[]) => void) {
  const fade = brake / 2,
    beat = Math.sqrt(pull - fade * fade);
  let ways = start.map((at) => ({ goal: at, off: 0, speed: 0 })),
    next: number[] | undefined,
    began = 0,
    frame = 0;
  const at = (seconds: number) =>
    ways.map(({ goal, off, speed }) => {
      const left = Math.exp(-fade * seconds),
        swing = (speed + fade * off) / beat,
        cos = Math.cos(beat * seconds),
        sin = Math.sin(beat * seconds);
      return {
        place: goal + left * (off * cos + swing * sin),
        speed: left * (speed * cos - (off * beat + fade * swing) * sin),
      };
    });
  const go = (goals: number[], all: { place: number; speed: number }[], time: number) => {
    ways = all.map(({ place, speed }, i) => {
      const goal = goals[i] ?? 0;
      return { goal, off: place - goal, speed };
    });
    next = undefined;
    began = time;
  };
  const tick = (now: number) => {
    const all = at((now - began) / 1000),
      rests = all.every(
        ({ place, speed }, i) => Math.abs(place - (ways[i]?.goal ?? 0)) < NEAR && Math.abs(speed) < SLOW,
      );
    draw(rests ? ways.map(({ goal }) => goal) : all.map(({ place }) => place));
    // Several wishes in one frame, as from a fast mouse, count as one
    if (next) go(next, all, now);
    else if (rests) {
      go(
        ways.map(({ goal }) => goal),
        ways.map(({ goal }) => ({ place: goal, speed: 0 })),
        now,
      );
      frame = 0;
      return;
    }
    frame = requestAnimationFrame(tick);
  };
  return {
    to(goals: number[], from?: number[]) {
      if (from)
        go(
          goals,
          from.map((place) => ({ place, speed: 0 })),
          performance.now(),
        );
      else next = goals;
      frame ||= requestAnimationFrame(tick);
    },
    /** After this only `to` with a place to begin at starts it again */
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
  };
}
