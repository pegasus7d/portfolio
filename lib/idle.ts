/** Runs something once the page has a free moment, and returns the way to call that off. Safari never says when that is, so there it comes a little later. */
export function whenIdle(run: () => void) {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(run, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(run, 300);
  return () => clearTimeout(id);
}
