"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useScroll } from "@/hooks/useScroll";

interface Stop {
  href: string;
  title: string;
}
interface PageBarProps {
  back: Stop;
  title: string;
  previous?: Stop | undefined;
  next?: Stop | undefined;
}

const Arrow = ({ flip }: { flip?: boolean }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 16 16"
    aria-hidden="true"
    style={flip ? { transform: "scaleX(-1)" } : undefined}
  >
    <path
      d="M9.5 3L4.5 8l5 5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** How far down the bar reaches: it sticks at 80 and is 56 high */
const BAR_ENDS = 136;

/** The way back, and the way on. It stays in reach, and names the page once its title has scrolled away. */
export default function PageBar({ back, title, previous, next }: PageBarProps) {
  const [away, setAway] = useState(false);
  const [hidden, setHidden] = useState(false);
  const last = useRef<number>(undefined);
  useScroll(() => {
    // imperative: the title belongs to the page, which is made on the server and cannot share a ref
    const heading = document.querySelector("main h1");
    setAway(Boolean(heading && heading.getBoundingClientRect().bottom <= BAR_ENDS));
    // Out of the way while reading down, back as soon as someone scrolls up
    const y = window.scrollY,
      before = (last.current ??= y);
    if (Math.abs(y - before) < 8) return;
    setHidden(y > before && y > 120);
    last.current = y;
  });
  return (
    <nav className="pb" aria-label="Page" data-away={away || undefined} data-hidden={hidden || undefined}>
      <Link href={back.href} className="pb-back">
        <span>
          <Arrow />
        </span>
        {back.title}
      </Link>
      <b aria-hidden="true">{title}</b>
      {(previous ?? next) && (
        <div>
          {previous && (
            <Link href={previous.href} aria-label={`Previous: ${previous.title}`} title={previous.title}>
              <Arrow />
            </Link>
          )}
          {next && (
            <Link href={next.href} aria-label={`Next: ${next.title}`} title={next.title}>
              <Arrow flip />
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
