import { orders } from "@/components/world/orders";

const canBeSeen = (link: Element | null) => link?.checkVisibility({ visibilityProperty: true }) ?? false;

/**
 * Gives the keyboard back to a link without the mark around it. Somebody who came with the mouse or a finger knows where they are,
 * but after Escape or Back the browser takes them for a keyboard. The next key, or leaving the link, brings the mark back.
 */
function focusQuietly(link: HTMLElement) {
  link.dataset.quiet = "";
  const loud = () => {
    delete link.dataset.quiet;
    link.removeEventListener("blur", loud);
    window.removeEventListener("keydown", loud);
  };
  link.focus({ preventScroll: true });
  link.addEventListener("blur", loud);
  window.addEventListener("keydown", loud);
}

/**
 * Opens the resume over the page. The browser's own dialog keeps the keyboard inside, closes on
 * Escape and holds the page behind still. Back closes it too, as people expect on a phone: opening it adds a step to
 * the history of the browser, and closing it takes that step away again. Gives back the way to clean up.
 */
export function openSheet(dialog: HTMLDialogElement, onClosed: () => void) {
  const from = document.activeElement,
    // The browser marks a link that was reached with the keyboard, and not one that was clicked. One that got the keyboard back
    // quietly keeps its mark for the browser, so a second click looks like a key
    withKeyboard = Boolean(from?.matches(":focus-visible:not([data-quiet])"));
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
    if (e.key !== "Tab") return;
    // The browser would step out to its own buttons between the last link and the first
    const stops = [...dialog.querySelectorAll<HTMLElement>("a[href], button")],
      first = stops.at(0),
      last = stops.at(-1),
      at = document.activeElement;
    const next = e.shiftKey
      ? at === first || at === dialog
        ? last
        : undefined
      : at === last || at === dialog
        ? first
        : undefined;
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };
  const onOwnStep = () => {
    const state: unknown = window.history.state;
    return typeof state === "object" && state !== null && "resume" in state;
  };
  /** The link may be gone, like the chest when the 3D world gave up. Then the menu has the same resume, or the button that opens the menu. */
  const giveBack = () => {
    const inMenu = (what: string) => document.querySelector<HTMLElement>(`header nav ${what}`);
    const ways = [from instanceof HTMLElement ? from : null, inMenu("a[aria-haspopup=dialog]"), inMenu("button")];
    const way = ways.find(canBeSeen);
    if (withKeyboard) way?.focus({ preventScroll: true });
    else if (way) focusQuietly(way);
  };
  let frame = 0;
  // After a step back to an address like /#contact the browser takes the keyboard to that section, so it is given back a moment later.
  // It also shows the beginning of the section for a moment, and there the chest is out of the picture. That passes, so it waits for it.
  const over = (frames = 10) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (frames && from?.isConnected && !canBeSeen(from)) {
        over(frames - 1);
        return;
      }
      giveBack();
      onClosed();
    });
  };
  const closed = () => {
    // The message comes late. If it was opened again in between, as React does in development, it is not about this opening.
    if (dialog.open) return;
    giveBack();
    if (onOwnStep()) window.history.back();
    else over();
  };
  const stepped = () => {
    if (onOwnStep()) return;
    if (dialog.open) dialog.close();
    else over();
  };

  dialog.addEventListener("pointerdown", down);
  dialog.addEventListener("click", click);
  dialog.addEventListener("keydown", key);
  dialog.addEventListener("close", closed);
  window.addEventListener("popstate", stepped);
  // Still there after loading the page again, or when React starts this twice in development
  if (!onOwnStep()) window.history.pushState({ ...window.history.state, resume: true }, "");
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
    window.removeEventListener("popstate", stepped);
    cancelAnimationFrame(frame);
    dialog.close();
  };
}
