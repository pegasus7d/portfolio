"use client";

import { Component, createRef, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { report } from "@/lib/report";
import { useTimer } from "@/hooks/useTimer";
import { wayBack } from "./again";
import BusyButton from "./BusyButton";

interface Note {
  /** What did not work, in one sentence. Leave it out for a picture that nobody will miss. */
  say?: string;
  /** For a whole section, so links to it and the trip still find it */
  id?: string;
  /** For a part that again() brings: a name of its own. If it is missing, its place keeps the height it had and nothing below it moves. */
  room?: string;
}

/** A part that loads later did not arrive. It says so in the place of that part, and asks for it again without leaving the page. */
function Missing({
  load,
  onBack,
  room = "",
}: {
  load: () => Promise<void>;
  onBack: () => void;
  room?: string | undefined;
}) {
  // Asked while React is still drawing, because then the words of the server stand there for the last time
  // imperative: those words are not React's yet, so no ref leads to them
  const [high] = useState(() => document.getElementById(room)?.offsetHeight);
  const [busy, setBusy] = useState(false);
  const [words, setWords] = useState("");
  const timer = useTimer();
  // A moment later, because a screen reader only reads what changes in a note that is already there
  useEffect(() => {
    if (busy) return;
    timer.once(100, () => setWords("This part did not load."));
    return timer.stop;
  }, [busy, timer]);
  const ask = async () => {
    setBusy(true);
    setWords("Trying again…");
    try {
      await load();
      onBack();
    } catch {
      // Already in our log. The note stays, and says it once more.
      setBusy(false);
    }
  };
  return (
    <div style={{ minHeight: high }}>
      <div className="late-note">
        <p role="status">{words}</p>
        <BusyButton className="btn-secondary" busy={busy} onClick={() => void ask()}>
          Try again
        </BusyButton>
      </div>
    </div>
  );
}

/**
 * Reports what broke and says so in its place. "Try again" loads the page again: Next.js offers a softer retry,
 * but that cannot bring back a file that failed to load, which is the likeliest thing to break here.
 */
function Broken({
  error,
  say,
  id,
  room,
  page,
  onBack,
}: Note & { error: unknown; page?: boolean; onBack?: () => void }) {
  useEffect(() => {
    report(error);
  }, [error]);
  const load = wayBack(error);
  if (say && load && onBack) return <Missing load={load} onBack={onBack} room={room} />;
  return (
    say && (
      <section
        id={id}
        role="alert"
        className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-4 py-24 text-center"
      >
        <h2 className="text-xl font-semibold">{say}</h2>
        <p className="text-muted">Something on my side broke. Trying again often helps.</p>
        <button type="button" className="btn-primary" onClick={() => location.reload()}>
          Try again
        </button>
        {page && (
          // eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load also clears whatever broke
          <a href="/" className="btn-secondary">
            Back to home
          </a>
        )}
      </section>
    )
  );
}

/**
 * For app/error.tsx and app/global-error.tsx, which Next.js sends with every page. It lives in this file because
 * every page has this one already. Anywhere else, each of the two would bring its own copy.
 */
export const PageError = ({ error }: { error: unknown }) => (
  <Broken page error={error} say="This page hit rough water" />
);

/**
 * Keeps a broken part from taking the page with it. Put it around anything that loads later or draws in 3D.
 * Next.js has catchError for this, but it brings its old error page along, which is too heavy for the home page.
 */
export default class Safe extends Component<
  Note & { children: ReactNode },
  { broke?: { error: unknown } | undefined }
> {
  override state: { broke?: { error: unknown } | undefined } = {};
  static getDerivedStateFromError(error: unknown) {
    return { broke: { error } };
  }
  place = createRef<HTMLDivElement>();
  override componentDidUpdate(_: unknown, before: typeof this.state) {
    const place = this.place.current;
    // The button that was pressed is gone, so the keyboard goes on from the part that came back
    if (!place || !before.broke || this.state.broke || document.activeElement !== document.body) return;
    place.tabIndex = -1;
    place.focus({ preventScroll: true });
  }
  override render() {
    const { broke } = this.state,
      { children, ...note } = this.props,
      shown = broke ? <Broken {...broke} {...note} onBack={() => this.setState({ broke: undefined })} /> : children;
    return note.room ? (
      // flow-root: the space above a part belongs to its height
      <div ref={this.place} id={note.room} className="flow-root">
        {shown}
      </div>
    ) : (
      shown
    );
  }
}
