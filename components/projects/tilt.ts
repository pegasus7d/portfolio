import { spring } from "@/lib/spring";

/** How far a card leans, in degrees, and how far it comes up, in pixels */
const LEAN = 3,
  UP = -4;
const place = (up: number, x: number, y: number) =>
  `perspective(1000px) translateY(${up}px) rotateX(${x}deg) rotateY(${y}deg)`;
/** A card that lies flat. The same words as the engine writes, so nothing changes when it starts. */
export const FLAT = place(0, 0, 0);

/** Lets a card lean towards the mouse, as if it hung on springs. `x` and `y` go from 0 to 1 over the card. */
export function tilt(card: HTMLElement) {
  const { to, stop } = spring({ pull: 260, brake: 28 }, [0, 0, 0], ([up = 0, x = 0, y = 0]) => {
    card.style.transform = place(up, x, y);
  });
  return {
    lean: (x: number, y: number) => to([UP, (0.5 - y) * 2 * LEAN, (x - 0.5) * 2 * LEAN]),
    rest: () => to([0, 0, 0]),
    stop,
  };
}
