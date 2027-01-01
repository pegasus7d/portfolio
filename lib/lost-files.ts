/**
 * For the files that come with a page. A whole page shares a few of them, so one that gets lost on a bad connection leaves every
 * button dead: the words of the server stay, React waits for the file for ever, and nobody hears of it.
 * This asks once more by itself. Then it says so in each part with buttons, tells our log, and "Try again" really loads the file again.
 * After that React goes on where it waited, so nothing on the page moves or is lost.
 *
 * The layout sends the text of this function in the head, before all files, because React itself can be the one that is lost.
 * So it may use nothing from outside itself, and is given the page. Returns the way to stop it. What loads later has its own way: components/ui/again.tsx.
 */
export function heedLostFiles(page: Document) {
  const lost = new Set<string>(),
    notes: { part: HTMLElement; note: HTMLElement; words: HTMLElement; button: HTMLButtonElement }[] = [];
  let coming = false,
    soon: ReturnType<typeof setTimeout> | undefined,
    speak: ReturnType<typeof setTimeout> | undefined;

  const say = (words: string, busy: boolean) => {
    for (const note of notes) {
      note.words.textContent = words;
      note.button.setAttribute("aria-disabled", String(busy));
    }
  };
  const tell = () => {
    const main = page.querySelector("main"),
      parts = [...page.querySelectorAll<HTMLElement>("main section:not(section section)")].filter((part) =>
        part.querySelector("button"),
      ),
      places = parts.length || !main ? parts : [main],
      // Read out once, not once for each part: only the note in the part that the reader can see speaks
      near = places.find((part) => part.getBoundingClientRect().bottom > innerHeight / 2);
    for (const part of places) {
      const note = page.createElement("div"),
        box = page.createElement("div"),
        words = page.createElement("p"),
        button = page.createElement("button");
      note.className = "lost-note";
      box.className = "late-note";
      if (part === near) words.setAttribute("role", "status");
      button.type = "button";
      button.className = "btn btn-second";
      button.textContent = "Try again";
      box.append(words, button);
      note.append(box);
      part.append(note);
      notes.push({ part, note, words, button });
    }
    const files = [...lost].map((src) => src.replace("/_next/", "")).join(", ");
    navigator.sendBeacon(
      "/api/problem",
      JSON.stringify({
        what: `Files of the page did not load: ${files}`,
        where: "",
        page: location.pathname,
        phone: matchMedia("(pointer: coarse)").matches,
      }),
    );
  };
  /** Every file is here. The notes go first, because React does not know them and would draw the whole page anew. */
  const wake = () => {
    for (const { part, note, button } of notes.splice(0)) {
      // The button that was pressed goes away, so the keyboard goes on from the part it was in
      if (button === page.activeElement) {
        part.tabIndex = -1;
        part.focus({ preventScroll: true });
      }
      note.remove();
    }
    for (const src of lost) {
      const script = page.createElement("script");
      script.setAttribute("async", "");
      script.setAttribute("src", src);
      page.head.append(script);
    }
    lost.clear();
  };
  /** Brings the files into the browser's memory, and only then runs them */
  const ask = async (pressed: boolean) => {
    soon = undefined;
    coming = true;
    const answers = await Promise.all(
      [...lost].map((src) =>
        fetch(src)
          .then(async (file) => {
            await file.text();
            return file.status;
          })
          .catch(() => 0),
      ),
    );
    coming = false;
    if (answers.every((status) => status === 200)) {
      wake();
      return;
    }
    // A newer version of the site has other files, so only a new page helps
    if (pressed && answers.includes(404)) {
      location.reload();
      return;
    }
    if (!notes.length) tell();
    // A moment later, because a screen reader only reads what changes in a note that is already there
    speak = setTimeout(say, 100, "This part did not load.", false);
  };
  const hear = (e: Event) => {
    const script = e.target;
    // Only the files that stand in the page. What loads later is made without this mark, and who asked for it hears of it.
    if (!(script instanceof HTMLScriptElement) || !script.hasAttribute("async")) return;
    // As it is written in the page: the loader knows a file by that, not by its full address
    const src = script.getAttribute("src");
    if (!src?.startsWith("/_next/")) return;
    // Nobody else may hear of it, or React would take away the whole page
    e.stopImmediatePropagation();
    lost.add(src);
    // While something is on its way, or a note stands there, the next round takes this one along
    if (soon || coming || notes.length) return;
    soon = setTimeout(() => void ask(false), 1000);
  };
  /** Heard at the window, because while React waits for a file it stops every press before it gets to the button */
  const press = (e: Event) => {
    if (coming || !notes.some(({ button }) => button === e.target)) return;
    say("Trying again…", true);
    void ask(true);
  };
  addEventListener("error", hear, true);
  addEventListener("click", press, true);
  return () => {
    removeEventListener("click", press, true);
    removeEventListener("error", hear, true);
    clearTimeout(soon);
    clearTimeout(speak);
  };
}
