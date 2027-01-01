import type { ReactNode } from "react";
import "./choices.css";

interface Props {
  /** What this row is for, read out by a screen reader */
  label: string;
  /** Its own class, for what only this row has. "choices-tray" puts the buttons into one tray, "choices-press" lets them give way. */
  className?: string;
  names: readonly string[];
  /** The place of the chosen one, or -1 for none */
  at: number;
  onPick: (at: number) => void;
  /** What a button shows, if that is more than its name */
  draw?: (name: string) => ReactNode;
  before?: ReactNode;
  after?: ReactNode;
}

/** A row of buttons where one is chosen. The one place for it: same look, same size, same words for a screen reader. */
export default function Choices({ label, className = "", names, at, onPick, draw, before, after }: Props) {
  return (
    <div className={`choices ${className}`.trim()} role="group" aria-label={label}>
      {before}
      {names.map((name, i) => (
        <button key={name} type="button" aria-pressed={i === at} onClick={() => onPick(i)}>
          {draw ? draw(name) : name}
        </button>
      ))}
      {after}
    </div>
  );
}
