import type { ReactNode, Ref } from "react";
import "./button.css";
import "./fold.css";

/** How the line to press looks. Gold: it opens something more, like every gold line. Words: a longer version of the text above it, so one reads on. Own: it belongs to a box that gives it a look, like the log under the shop demo */
const LOOKS = { gold: "fold", words: "fold-words", own: "" };
const LINES = { gold: "btn btn-line", words: undefined, own: undefined };

interface Props {
  title: ReactNode;
  look: keyof typeof LOOKS;
  /** Its place on the page, or its own look */
  className?: string;
  ref?: Ref<HTMLDetailsElement>;
  children: ReactNode;
}

/** Something that is folded away until somebody asks for it. `title` is the line to press. */
export default function Fold({ title, look, className = "", ref, children }: Props) {
  return (
    <details className={`${LOOKS[look]} ${className}`.trim() || undefined} ref={ref}>
      <summary className={LINES[look]}>{title}</summary>
      {children}
    </details>
  );
}
