export type Cables = Record<string, string>;

/**
 * Draws a cable from each app to the hub, and keeps it attached while the page scrolls or changes
 * size. Gives the drawn lines to `onMove`. Returns the way to stop.
 */
export function followCables(board: HTMLElement, hub: HTMLElement, apps: string[], onMove: (cables: Cables) => void) {
  const measure = () => {
    const base = board.getBoundingClientRect(),
      end = hub.getBoundingClientRect();
    const paths: Cables = {};
    for (const el of board.querySelectorAll<HTMLElement>("[data-app]")) {
      const app = el.dataset.app ?? "",
        i = apps.indexOf(app),
        from = el.getBoundingClientRect();
      if (i < 0) continue;
      const x1 = from.left + from.width / 2 - base.left,
        y1 = from.bottom - base.top;
      const spread = Math.min(48, end.width / 10);
      const x2 = end.left + end.width / 2 - base.left + (i - (apps.length - 1) / 2) * spread;
      const y2 = end.top - base.top;
      const sag = Math.max(40, (y2 - y1) * 0.55);
      paths[app] = `M${x1} ${y1} C${x1} ${y1 + sag} ${x2} ${y2 - sag} ${x2} ${y2}`;
    }
    onMove(paths);
  };
  measure();
  const sizes = new ResizeObserver(measure);
  sizes.observe(board);
  // The result box stays in view while the page scrolls, and the cables stay attached to it
  let frame = 0;
  const follow = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      measure();
    });
  };
  if (apps.length) window.addEventListener("scroll", follow, { passive: true });
  return () => {
    sizes.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", follow);
  };
}
