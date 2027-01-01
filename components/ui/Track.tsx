import "./track.css";

/** How far something is: a thin line that fills up. `at` goes from 0 to 1. A screen reader gets the words beside it. */
export default function Track({ at, done }: { at: number; done?: boolean }) {
  return (
    <span className="track">
      <i style={{ transform: `scaleX(${at})` }} data-done={done || undefined} />
    </span>
  );
}
