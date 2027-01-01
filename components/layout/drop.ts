import { wantsCalm } from "@/lib/motion";
import { arrivesIn, spring } from "@/lib/spring";

/** In ms. It goes faster than it comes: whoever closes a menu is done with it. */
const AWAY = 150,
  SHADE = 200,
  CALM = 500;
/** The phone menu before it comes down */
export const ABOVE = "translateY(-8px) scale(0.95)";

/**
 * The phone menu drops down from the bar, with a shade over the page behind it. Both can turn round at any moment.
 * For people who want less motion it only fades.
 */
export function dropDown(panel: HTMLElement, shade: HTMLElement) {
  const drop = spring(arrivesIn(0.3, 0.15), [0, 0, 1], ([seen = 1, y = 0, size = 1]) => {
    panel.style.opacity = String(seen);
    panel.style.transform = y === 0 && size === 1 ? "none" : `translateY(${y}px) scale(${size})`;
  });
  let gone: ReturnType<typeof setTimeout> | undefined;
  /** Where it is at this moment, also on its way */
  const now = () => {
    const { opacity, transform } = getComputedStyle(panel),
      { a, f } = new DOMMatrix(transform);
    return [Number(opacity), f, a];
  };
  const shadeTo = (seen: number) => {
    void getComputedStyle(shade).opacity;
    shade.style.transition = `opacity ${SHADE}ms ease-out`;
    shade.style.opacity = String(seen);
  };
  return {
    come() {
      clearTimeout(gone);
      const from = now();
      panel.style.transition = "none";
      drop.to([1, 0, 1], from);
      shadeTo(1);
    },
    /** `then` is called when nothing is to be seen any more */
    leave(then: () => void) {
      const calm = wantsCalm();
      if (calm) drop.to([0, 0, 1], now());
      else {
        drop.stop();
        panel.style.transition = `opacity ${AWAY}ms ease-out, transform ${AWAY}ms ease-out`;
        panel.style.opacity = "0";
        panel.style.transform = "translateY(-4px) scale(0.97)";
      }
      shadeTo(0);
      clearTimeout(gone);
      gone = setTimeout(then, calm ? CALM : SHADE);
    },
    stop() {
      drop.stop();
      clearTimeout(gone);
    },
  };
}
