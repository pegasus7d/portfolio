import { report } from "./report";

/**
 * For something that must always be true, where a mistake would otherwise pass in silence.
 * In development and in tests it stops with an error. For a real visitor it only reports and
 * returns false, so the page carries on:  if (!holds(button, "…")) return;  After that line TypeScript knows it is there.
 * Say what is wrong and where to fix it.
 */
export function holds<T>(ok: T, wrong: string): ok is T & {} {
  if (ok) return true;
  const error = new Error(wrong);
  if (process.env.NODE_ENV !== "production") throw error;
  // In the browser's console too, so a test on the built site can see it
  if (report(error)) console.error(error);
  return false;
}
