import type { ComponentProps, Ref } from "react";
import Link from "next/link";
import "./button.css";

/**
 * Main: the one thing to do in a view, never two beside each other. Second: what else can be done there.
 * Line: opens or plays more of what is here. Round: only a sign, so it needs an aria-label.
 * Own: something with a look of its own, such as a port on the map. It needs its reason in the line above: // own look: <why>
 */
const LOOKS = { main: "btn btn-main", second: "btn btn-second", line: "btn btn-line", round: "btn btn-round", own: "" };

interface Look {
  look: keyof typeof LOOKS;
  /** Its place on the page, or its own look */
  className?: string;
}
type Press = Look &
  Omit<ComponentProps<"button">, "type" | "aria-disabled"> & {
    /** Then a press does nothing, but the keyboard stays on it: the browser takes it away from a `disabled` button */
    busy?: boolean;
    href?: undefined;
  };
type Lead = Look &
  Omit<ComponentProps<"a">, "href" | "onClick" | "onMouseEnter" | "onTouchStart"> & {
    href: string;
    ref?: Ref<HTMLAnchorElement>;
    /** Loads the page anew, which also clears whatever broke */
    fresh?: boolean;
  };

/** Everything one presses, in one place: a button, or with `href` a link that looks like one. */
export default function Button({ look, className = "", ...rest }: Press | Lead) {
  const name = `${LOOKS[look]} ${className}`.trim() || undefined;
  if (rest.href === undefined) {
    const { busy, onClick, ...more } = rest;
    return (
      <button
        {...more}
        type="button"
        className={name}
        aria-disabled={busy || undefined}
        onClick={busy ? undefined : onClick}
      />
    );
  }
  // A page of this site opens without loading everything again. A file, a mail or another site does not
  const { href, fresh, ...more } = rest;
  return href.startsWith("/") && !fresh && more.download === undefined ? (
    <Link {...more} href={href} className={name} />
  ) : (
    <a {...more} href={href} className={name} />
  );
}
