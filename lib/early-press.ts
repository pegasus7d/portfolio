/** Said by instrumentation-client.ts just before React starts: from then on React hears every press itself */
export const REACT_STARTS = "portfolio:react-starts";
/** Said by components/layout/Awake.tsx when React has taken over the page, so every button works */
export const AWAKE = "portfolio:awake";

/**
 * On a phone connection a page can be seen more than a second before its buttons work, and a press in that time was lost.
 * This remembers the last one, shows at once that it was felt, and does it when the page is awake. Once, and only while it is
 * still what the visitor wants: not after 5 seconds, a scroll, Escape or a press on something else.
 *
 * Only what opens or switches something on this page. Nothing here may leave the page or send something; links do their work without this.
 *
 * The layout sends the text of this function in the head, because it has to hear the first press. So it may use nothing from
 * outside itself, and is given the page and the two names above. Returns the way to stop it.
 */
export function keepPress(page: Pick<Document, "contains">, reactStarts: string, pageAwake: string) {
  const MAY = ".menu-button, .hl-button, .gu button, .gd-play, .choices > button",
    LATE = 5000,
    SCROLLED = 40;
  let kept: { button: HTMLElement; y: number } | undefined,
    late: ReturnType<typeof setTimeout> | undefined,
    reactHears = false;

  const forget = () => {
    clearTimeout(late);
    kept?.button.removeAttribute("data-felt");
    kept = undefined;
  };
  const press = (e: Event) => {
    forget();
    const button = e.isTrusted && e.target instanceof Element ? e.target.closest<HTMLElement>(MAY) : null;
    if (reactHears || !button) return;
    kept = { button, y: scrollY };
    button.setAttribute("data-felt", "");
    late = setTimeout(forget, LATE);
  };
  const scrolled = () => {
    if (kept && Math.abs(scrollY - kept.y) > SCROLLED) forget();
  };
  const key = (e: KeyboardEvent) => {
    if (reactHears || e.key === "Escape") forget();
  };
  const starts = () => {
    reactHears = true;
  };
  const stop = () => {
    forget();
    removeEventListener("click", press, true);
    removeEventListener("pointerdown", forget, true);
    removeEventListener("keydown", key, true);
    removeEventListener("scroll", scrolled);
    removeEventListener(reactStarts, starts);
    removeEventListener(pageAwake, awake);
  };
  const awake = () => {
    const button = kept?.button;
    // First of all, so that this click is not heard here again
    stop();
    if (button && page.contains(button)) button.click();
  };
  addEventListener("click", press, true);
  addEventListener("pointerdown", forget, true);
  addEventListener("keydown", key, true);
  addEventListener("scroll", scrolled, { passive: true });
  addEventListener(reactStarts, starts);
  addEventListener(pageAwake, awake);
  return stop;
}
