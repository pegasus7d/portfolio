const SIGNS = {
  play: "M4 2.5v11l9.5-5.5z",
  pause: "M4 3h3v10H4zM9 3h3v10H9z",
  /** Ends it: the next press begins again from the start */
  stop: "M3.5 3.5h9v9h-9z",
};

/** The one set of signs for everything that plays */
export default function PlaySign({ is }: { is: keyof typeof SIGNS }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d={SIGNS[is]} />
    </svg>
  );
}
