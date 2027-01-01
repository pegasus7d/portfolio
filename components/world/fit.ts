/**
 * Tells how tall the content on show is, marked data-on, and again whenever that content grows or shrinks. It starts
 * after `wait`, when the old words are gone. Returns the way to stop.
 */
export function followHeight(box: HTMLElement, wait: number, onHeight: (height: number) => void) {
  const shown = [...box.querySelectorAll<HTMLElement>("[data-on]")].filter((el) => el.offsetParent === box);
  const grown = new ResizeObserver(() => onHeight(Math.max(...shown.map((el) => el.offsetTop + el.offsetHeight))));
  const timer = setTimeout(() => shown.forEach((el) => grown.observe(el)), wait);
  return () => {
    clearTimeout(timer);
    grown.disconnect();
  };
}
