import { nearer } from "@/lib/smooth";

/**
 * One step of an extra on its way in or out: how much of it is there now, and is it still moving where somebody can see it?
 * `here` is how much of it belongs in the picture. While that is nothing, nobody is looking, and it changes at once.
 */
export function fade(
  much: number,
  { goal, here, step, waits }: { goal: 0 | 1; here: number; step: number; waits?: boolean | undefined },
) {
  if (!here) return { much: goal, moving: false };
  if (waits && goal > much) return { much, moving: false };
  const now = Math.abs(goal - much) < 0.01 ? goal : nearer(much, goal, 2.5, step);
  return { much: now, moving: now !== goal };
}
