import { itemAt } from "@/lib/list";
import { share } from "@/lib/smooth";
import { CHAPTERS, SCROLL_SPY_IDS, dispatchJourney, isSettling, placeNow, settleOn } from "@/lib/journey";
import type { JourneyStepId, Place } from "@/lib/journey";
import { holdPlace } from "./hold";

/** The place that was written down with this address, if the reader has been here before */
function placeKept(): Place | undefined {
  const state: unknown = window.history.state;
  if (typeof state !== "object" || !state || !("reader" in state)) return undefined;
  const { reader } = state;
  if (typeof reader !== "object" || !reader || !("id" in reader) || !("past" in reader)) return undefined;
  const { id, past } = reader,
    chapter = CHAPTERS.find((c) => c.id === id);
  return chapter && typeof past === "number" ? { id: chapter.id, past } : undefined;
}
/** Writes down where the reader stands, with this address. Back, Forward and loading again find it there. */
function keepPlace() {
  // After Back the address is already the next page, while this one is still shown for a moment
  if (window.location.pathname !== "/") return;
  window.history.replaceState({ ...window.history.state, reader: placeNow() }, "");
}

/** The chapter the reader is in, and how much of the page is behind them */
function whereNow() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight,
    progress = scrollable <= 0 ? 1 : share(window.scrollY / scrollable);
  let activeId: JourneyStepId = CHAPTERS[0].id;
  if (progress > 0.995) activeId = itemAt(CHAPTERS, CHAPTERS.length - 1).id;
  else {
    const line = window.innerHeight * 0.4;
    for (const id of SCROLL_SPY_IDS) {
      // The sections belong to other parts of the page and load at different times, so they are looked up each time
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= line) activeId = id;
    }
  }
  return { activeId, progress };
}

/**
 * Follows the reader through the home page: tells the menu where they are, keeps the address up to date, and brings
 * them to a section when a link asks for it. Returns the way to stop.
 */
export function followReader() {
  let naming: ReturnType<typeof setTimeout> | undefined;
  /** The address follows the reader, so a copied link opens at the same place */
  const nameAddress = () => {
    const { activeId } = whereNow(),
      hash = activeId === CHAPTERS[0].id ? "" : `#${activeId}`;
    // Someone who presses a link right after scrolling is already on the next page, and its address is not ours to write
    if (isSettling() || window.location.pathname !== "/") return;
    keepPlace();
    if (window.location.hash !== hash)
      window.history.replaceState(window.history.state, "", `/${window.location.search}${hash}`);
  };
  const update = () => {
    const now = whereNow();
    dispatchJourney(now);
    clearTimeout(naming);
    naming = setTimeout(nameAddress, 300);
  };
  // A link to a section, clicked here or opened from somewhere else
  const onClick = (e: MouseEvent) => {
    // The press may lead away or open the menu, before the timer above has written the place and its address down
    keepPlace();
    nameAddress();
    const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href*="#"]') : null;
    if (link?.pathname === "/" && link.hash) setTimeout(() => settleOn(link.hash.slice(1)));
  };
  const letGo = holdPlace();
  /** Back to where the reader was with this address. False if they have never been here. */
  const goBack = () => {
    const kept = window.location.pathname === "/" ? placeKept() : undefined;
    if (kept) settleOn(kept.id, kept.past);
    return Boolean(kept);
  };
  if (!goBack() && window.location.hash) settleOn(window.location.hash.slice(1));

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  // First of all, before the press opens something that adds a step to the history, such as the menu: the place belongs to this step
  document.addEventListener("click", onClick, { capture: true });
  // Back on this page itself. The browser would go to the beginning of the section in the address.
  window.addEventListener("popstate", goBack);
  // Wait a frame so the menu and side dots are listening before the first update
  const frame = requestAnimationFrame(update);

  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(naming);
    letGo();
    document.removeEventListener("click", onClick, { capture: true });
    window.removeEventListener("popstate", goBack);
    window.removeEventListener("scroll", update);
    window.removeEventListener("resize", update);
  };
}
