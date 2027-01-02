const canBeSeen = (el: Element | null | undefined) => el?.checkVisibility({ visibilityProperty: true }) ?? false;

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

/** The browser tells of a step back a moment later. Then everything that listens has to know that the step was ours, not the reader's. */
let ourStep: "coming" | PopStateEvent | undefined;

/** Looks after the keyboard for a moment when something has closed: this long, in ms. Ends when the next one opens. */
const CARE = 500;
let caring = 0;

interface OnTop {
  /** The name of its step in the history of the browser */
  name: string;
  /** What the keyboard stays inside of */
  box: HTMLElement;
  /** The rest of the page cannot be reached meanwhile. The browser's own dialog does that by itself. */
  alone?: boolean;
  /** Who gets the keyboard when what had it before is gone */
  otherwise: () => (HTMLElement | null)[];
  isOpen: () => boolean;
  /** Back was pressed. Has to end in shut(). */
  close: () => void;
  onClosed: () => void;
}

/**
 * For everything that lies over the page, such as the resume and the phone menu. The keyboard stays inside, and goes back to where
 * it was. Back closes it, as people expect on a phone: opening adds a step to the history of the browser, and closing takes
 * that step away again. Call shut() when it has closed, and stop() to clean up.
 */
export function keepOnTop({ name, box, alone, otherwise, isOpen, close, onClosed }: OnTop) {
  const from = document.activeElement,
    // The browser marks a link that was reached with the keyboard, and not one that was clicked. One that got the keyboard back
    // quietly keeps its mark for the browser, so a second click looks like a key
    withKeyboard = Boolean(from?.matches(":focus-visible:not([data-quiet])"));
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    // The browser would step out to its own buttons between the last link and the first
    const stops = [...box.querySelectorAll<HTMLElement>("a[href], button")].filter(canBeSeen),
      first = stops.at(0),
      last = stops.at(-1),
      at = document.activeElement;
    const next = e.shiftKey
      ? at === first || at === box
        ? last
        : undefined
      : at === last || at === box
        ? first
        : undefined;
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };
  const onOwnStep = () => {
    const state: unknown = window.history.state;
    return typeof state === "object" && state !== null && name in state;
  };
  const addStep = () => {
    window.history.pushState({ ...window.history.state, [name]: true }, "");
  };
  /** Who may get the keyboard, the best first. What has left the page is not asked. */
  const ways = () =>
    [from instanceof HTMLElement && from !== document.body ? from : null, ...otherwise()].filter(
      (el) => el?.isConnected,
    );
  const giveBack = () => {
    const way = ways().find(canBeSeen);
    if (withKeyboard) way?.focus({ preventScroll: true });
    else if (way) focusQuietly(way);
  };
  /** All of the page beside the box. Not the resume, which can be opened from the menu */
  const behind = alone
    ? [...document.body.children].filter(
        (el) => el instanceof HTMLElement && !el.contains(box) && !el.matches("dialog"),
      )
    : [];
  const rest = (away: boolean) => {
    for (const el of behind) el.toggleAttribute("inert", away);
  };
  let held = true;
  /** Once only. It may have been opened again before this opening has cleaned up, and then the page is held by the next one */
  const letIn = () => {
    if (held) rest(false);
    held = false;
  };
  /**
   * The best way back may be out of the picture for a moment, as the chest is while the browser steps back, and what goes out of
   * the picture loses the keyboard. So it gets the keyboard when it shows itself, unless the visitor has taken it somewhere else.
   */
  const care = (given: Element | null, until?: number) => {
    caring = requestAnimationFrame((now) => {
      const at = document.activeElement,
        best = ways().at(0);
      if (at !== document.body && at !== given) return;
      const end = (until ??= now + CARE) <= now;
      if (at !== best && (end ? at === document.body : canBeSeen(best))) giveBack();
      if (!end) care(document.activeElement, until);
    });
  };
  let frame = 0;
  // After a step back to an address like /#contact the browser takes the keyboard to that section, so it is given back a moment later
  const over = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      giveBack();
      care(document.activeElement);
      onClosed();
    });
  };
  const stepped = (e: PopStateEvent) => {
    if (ourStep === "coming") ourStep = e;
    if (isOpen()) {
      if (onOwnStep()) return;
      // Opened again while the step back was still on its way
      if (ourStep === e) addStep();
      else close();
    } else if (!onOwnStep()) over();
  };

  box.addEventListener("keydown", key);
  window.addEventListener("popstate", stepped);
  cancelAnimationFrame(caring);
  rest(true);
  // Still there after loading the page again, or when React starts this twice in development
  if (!onOwnStep()) addStep();

  return {
    shut() {
      letIn();
      giveBack();
      if (onOwnStep()) {
        ourStep = "coming";
        window.history.back();
      } else over();
    },
    stop() {
      letIn();
      box.removeEventListener("keydown", key);
      window.removeEventListener("popstate", stepped);
      cancelAnimationFrame(frame);
    },
  };
}
