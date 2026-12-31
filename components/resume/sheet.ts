import { orders } from "@/components/world/orders";

/**
 * Opens the resume over the page. The browser's own dialog keeps the keyboard inside, closes on
 * Escape and holds the page behind still. Gives back the way to clean up.
 */
export function openSheet(dialog: HTMLDialogElement, onClosed: () => void) {
  const from = document.activeElement;
  let pressed: EventTarget | null = null;
  // Only a press that starts and ends beside the paper closes it, so selecting text never does
  const beside = (t: EventTarget | null) => t instanceof Element && !t.closest("[data-paper], [data-bar]");
  const down = (e: PointerEvent) => { pressed = e.target; };
  const click = (e: MouseEvent) => { if (beside(pressed) && beside(e.target)) dialog.close(); };
  // Escape closes the resume only, not the phone menu under it
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") e.stopPropagation();
    if (e.key !== "Tab") return;
    // The browser would step out to its own buttons between the last link and the first
    const stops = [...dialog.querySelectorAll<HTMLElement>("a[href], button")], first = stops.at(0), last = stops.at(-1), at = document.activeElement;
    const next = e.shiftKey ? (at === first || at === dialog ? last : undefined) : at === last || at === dialog ? first : undefined;
    if (next) { e.preventDefault(); next.focus(); }
  };
  const closed = () => {
    // The message comes late. If it was opened again in between, as React does in development, it is not about this opening.
    if (dialog.open) return;
    if (from instanceof HTMLElement && from.isConnected) from.focus({ preventScroll: true });
    onClosed();
  };

  dialog.addEventListener("pointerdown", down);
  dialog.addEventListener("click", click);
  dialog.addEventListener("keydown", key);
  dialog.addEventListener("close", closed);
  // The paper comes out of the chest in the world, or from below the screen when the chest is somewhere else
  const { x, y } = orders.chestAt ?? { x: window.innerWidth / 2, y: window.innerHeight * 1.04 };
  dialog.style.setProperty("--from-x", `${Math.round(x - window.innerWidth / 2)}px`);
  dialog.style.setProperty("--from-y", `${Math.round(y)}px`);
  dialog.showModal();
  dialog.scrollTo({ top: 0, behavior: "instant" });
  // The paper gets the keyboard first, so the arrow keys and Space scroll it at once
  dialog.querySelector<HTMLElement>("[data-paper]")?.focus({ preventScroll: true });

  return () => {
    dialog.removeEventListener("pointerdown", down);
    dialog.removeEventListener("click", click);
    dialog.removeEventListener("keydown", key);
    dialog.removeEventListener("close", closed);
    if (dialog.open) dialog.close();
  };
}
