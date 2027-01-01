import { TOUCH } from "./screens";

/** One broken thing can fail on every frame. More than this from one page says nothing new. */
const MOST = 3;
const told = new Set<string>();

/**
 * Sends one line about a problem to our own server log (app/api/problem). It says what went wrong, where in
 * the code, on which page, and whether it was a phone. Nothing about the visitor, and never what they typed
 * in the address after a "?". Returns true if this problem is new. Reporting may fail, but it may never break the page.
 */
export function report(problem: unknown) {
  if (process.env.NODE_ENV !== "production") return false;
  try {
    const { name = "", message = String(problem), stack = "" } = (problem ?? {}) as Partial<Error>;
    const what = message.replace(/\?\S*/g, "").slice(0, 200);
    // A film or a fade that was called off is not a problem, and a visitor's browser extensions are not ours
    if (name === "AbortError" || /-extension:/.test(stack) || told.size >= MOST || told.has(what)) return false;
    told.add(what);
    const [, file, spot] = /\/_next\/(\S+?\.js)\S*?(:\d+:\d+)/.exec(stack) ?? [];
    const where = file ? file + spot : "";
    navigator.sendBeacon(
      "/api/problem",
      JSON.stringify({ what, where, page: location.pathname, phone: matchMedia(TOUCH).matches }),
    );
    return true;
  } catch {
    return false;
  }
}
