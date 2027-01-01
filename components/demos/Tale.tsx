import { useRef } from "react";
import type { ReactNode } from "react";
import BusyButton from "@/components/ui/BusyButton";
import { Window } from "@/components/stageshow/kit/window";
import type { Story } from "./useStory";
import "./demos.css";
import "./tale.css";

/** The buttons of a story. The first one is always there, so the keyboard has a place to go when another one leaves. */
function Keys({ keys, busy, press }: Omit<Story<unknown>, "scene">) {
  const first = useRef<HTMLButtonElement>(null);
  return (
    <div className="tale-keys" role="group" aria-label="What to do next">
      {/* never changes: the first button stays the first, whatever its words are, so it keeps the keyboard */}
      {keys.map((words, i) => (
        <BusyButton
          key={i}
          ref={i ? undefined : first}
          className={keys.length > 1 ? "btn-secondary" : "btn-primary"}
          busy={busy}
          onClick={() => {
            if (i) first.current?.focus({ preventScroll: true });
            press(i);
          }}
        >
          {words}
        </BusyButton>
      ))}
    </div>
  );
}

/** What the product says in words. It keeps its room, so nothing below it moves. `short` is for two lines on a phone, and not three. */
export function Says({ short, children }: { short?: boolean; children: ReactNode }) {
  return (
    <p className="tale-says" data-short={short || undefined} aria-live="polite">
      {children}
    </p>
  );
}

interface Props {
  /** A person and a problem, in one short line */
  who: string;
  /** What is made up about it */
  foot: string;
  /** The name of the screen, as it stands in the window */
  title: string;
  /** A terminal and not an app */
  terminal?: boolean;
  /** The light is out. Only the words and the button can still be seen. */
  dark?: boolean;
  /** Small things at the right end of the window's bar */
  bar?: ReactNode;
  /** The product: what happens on its screen */
  children: ReactNode;
  /** The same moment in the world outside. It leads. */
  picture: ReactNode;
  story: Omit<Story<unknown>, "scene">;
}

/** The frame of a story: a screen of the product, standing in front of what it is about. */
export default function Tale({ who, foot, title, terminal, dark, bar, children, picture, story }: Props) {
  return (
    <div className="demo tale" data-dark={dark || undefined}>
      <p className="tale-who">{who}</p>
      <div className="tale-stage">
        <div className="tale-picture">
          {picture}
          <p className="tale-foot">{foot}</p>
        </div>
        <Window
          className="tale-app"
          title={title}
          toolbar={bar}
          chrome={terminal ? "terminal" : "native"}
          lights="grey"
        >
          {children}
          <Keys keys={story.keys} busy={story.busy} press={story.press} />
        </Window>
      </div>
    </div>
  );
}
