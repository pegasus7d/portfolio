import { REACT_STARTS } from "@/lib/early-press";
import { report } from "@/lib/report";

/** Next.js runs this file once, before the page comes alive. It listens for as long as the page is open. */

/** Milliseconds until everything has loaded. Above this a visitor has probably left. */
const VERY_SLOW = 10_000;

window.dispatchEvent(new Event(REACT_STARTS));

// Without an error inside, it is a notice from the browser or a script that is not ours
window.addEventListener("error", (e) => {
  if (e.error) report(e.error);
});
window.addEventListener("unhandledrejection", (e) => {
  report(e.reason);
});

// A tab opened in the background loads slowly on purpose
const hidden = document.hidden;
window.addEventListener(
  "load",
  () => {
    const ms = performance.now();
    if (ms > VERY_SLOW && !hidden && !document.hidden) report(`Very slow page: ${Math.round(ms / 1000)} s to load`);
  },
  { once: true },
);
