import { arrivesIn, spring } from "@/lib/spring";

const GLIDE = arrivesIn(0.35, 0.15);
/** Where the light was when it left the last link. Forgotten at once when no other link takes it over. */
let last: { left: number; width: number } | undefined;

/**
 * The light behind the link of the section you are in. Each link draws its own; this lets the new one begin where the
 * last one was, so it looks like one light that glides along. Give it to the light as its ref.
 */
export function glide(light: HTMLElement) {
  const { left, width } = light.getBoundingClientRect(),
    from = last;
  light.style.transformOrigin = "0 50%";
  const put = ([x = left, wide = width]: number[]) => {
    light.style.transform = x === left && wide === width ? "none" : `translateX(${x - left}px) scaleX(${wide / width})`;
  };
  const { to, stop } = spring(GLIDE, [left, width], put);
  if (from) {
    put([from.left, from.width]);
    to([left, width], [from.left, from.width]);
  }
  return () => {
    stop();
    const now = light.getBoundingClientRect();
    last = { left: now.left, width: now.width };
    queueMicrotask(() => {
      last = undefined;
    });
  };
}
