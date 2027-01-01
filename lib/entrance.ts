import { whileMotionIsFine } from "./motion";
import { share } from "./smooth";
import { comeIn, soften } from "./soften";

/** Each part takes 0.6 seconds, and begins a little after the one before it */
const TAKES = 0.6,
  LATER = 0.08;

/**
 * Hides the parts of an element, and brings them in one after another as soon as it comes on screen. Returns the way to undo it.
 * Nothing is hidden for someone who wants less motion.
 */
export function enter(el: HTMLElement) {
  return whileMotionIsFine(() => {
    const parts = [...el.children].filter((e) => e instanceof HTMLElement),
      all = TAKES + LATER * Math.max(0, parts.length - 1);
    const show = (seconds: number) =>
      parts.forEach((part, i) => {
        const come = comeIn(share((seconds - i * LATER) / TAKES));
        // A leftover transform would keep every section on its own layer
        part.style.transform = come < 1 ? `translateY(${24 * (1 - come)}px)` : "";
        part.style.opacity = come < 1 ? `${come}` : "";
      });
    const way = soften(
      all,
      (t) => t,
      (t) => show(t * all),
    );
    show(0);
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        way.to(1);
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    near.observe(el);
    return () => {
      near.disconnect();
      way.stop();
      show(all);
    };
  });
}
