import { orders } from "@/components/world/orders";
import { keepOnTop } from "@/lib/on-top";

/**
 * Opens the resume over the page. The browser's own dialog closes on Escape and holds the page behind still; the keyboard and
 * Back are in lib/on-top.ts. Gives back the way to clean up.
 */
export function openSheet(dialog: HTMLDialogElement, onClosed: () => void) {
  let pressed: EventTarget | null = null;
  // Only a press that starts and ends beside the paper closes it, so selecting text never does
  const beside = (t: EventTarget | null) => t instanceof Element && !t.closest("[data-paper], [data-bar]");
  const down = (e: PointerEvent) => {
    pressed = e.target;
  };
  const click = (e: MouseEvent) => {
    if (beside(pressed) && beside(e.target)) dialog.close();
  };
  // Escape closes the resume only, not the phone menu under it
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") e.stopPropagation();
  };
  const inMenu = (what: string) => document.querySelector<HTMLElement>(`header nav ${what}`);
  const top = keepOnTop({
    name: "resume",
    box: dialog,
    // The link may be gone, like the chest when the 3D world gave up, or the one in the phone menu. The chest and the menu have
    // the same resume, or else there is the button that opens the menu
    otherwise: () => [orders.chestButton ?? null, inMenu("a[aria-haspopup=dialog]"), inMenu("button")],
    isOpen: () => dialog.open,
    close: () => dialog.close(),
    onClosed,
  });
  const closed = () => {
    // The message comes late. If it was opened again in between, as React does in development, it is not about this opening.
    if (!dialog.open) top.shut();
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
    top.stop();
    dialog.close();
  };
}
