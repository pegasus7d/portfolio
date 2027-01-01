import { wantsCalm } from "./motion";

/**
 * The only place that scrolls the page. So whoever wonders why the page moved has one place to look, and nobody forgets
 * that app/globals.css makes every scroll glide unless it is told "instant".
 */

/** Goes to a height of the page, in pixels from its top */
export const scrollPageTo = (top: number, behavior: ScrollBehavior = "instant") => window.scrollTo({ top, behavior });
/** Goes this many pixels further down, or up when it is less than 0 */
export const scrollPageBy = (top: number, behavior: ScrollBehavior = "instant") => window.scrollBy({ top, behavior });
/** Brings the beginning of a part to the top, just below the menu */
export const scrollToPart = (part: Element, behavior: ScrollBehavior) =>
  part.scrollIntoView({ behavior, block: "start" });
/** The nearest place the page can really be scrolled to */
export const onPage = (top: number) =>
  Math.min(document.documentElement.scrollHeight - window.innerHeight, Math.max(0, top));
/** For a move that the visitor should see. Someone who asked for less motion is there at once. */
export const gently = (): ScrollBehavior => (wantsCalm() ? "instant" : "smooth");
