"use client";

import { Component, useEffect } from "react";
import type { ReactNode } from "react";
import { report } from "@/lib/report";

interface Note {
  /** What did not work, in one sentence. Leave it out for a picture that nobody will miss. */
  say?: string;
  /** For a whole section, so links to it and the trip still find it */
  id?: string;
}

/**
 * Reports what broke and says so in its place. "Try again" loads the page again: Next.js offers a softer retry,
 * but that cannot bring back a file that failed to load, which is the likeliest thing to break here.
 */
function Broken({ error, say, id, page }: Note & { error: unknown; page?: boolean }) {
  useEffect(() => {
    report(error);
  }, [error]);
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
export default class Safe extends Component<Note & { children: ReactNode }, { broke?: { error: unknown } }> {
  override state: { broke?: { error: unknown } } = {};
  static getDerivedStateFromError(error: unknown) {
    return { broke: { error } };
  }
  override render() {
    const { broke } = this.state,
      { children, ...note } = this.props;
    return broke ? <Broken {...broke} {...note} /> : children;
  }
}
