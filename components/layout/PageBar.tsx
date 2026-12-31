"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

interface Stop { href: string; title: string }
interface PageBarProps { back: Stop; title: string; previous?: Stop; next?: Stop }

const Arrow = ({ flip }: { flip?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M9.5 3L4.5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The way back, and the way on. It stays in reach, and names the page once its title has scrolled away. */
export default function PageBar({ back, title, previous, next }: PageBarProps) {
  const mark = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(false);
  const [hidden, setHidden] = useState(false);
  // Out of the way while reading down, back as soon as someone scrolls up
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setHidden(y > last && y > 120);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting && entry.boundingClientRect.top < 0), { rootMargin: "-160px 0px 0px 0px" });
    if (mark.current) seen.observe(mark.current);
    return () => seen.disconnect();
  }, []);
  return (
    <>
      <nav className="pb" aria-label="Page" data-away={away || undefined} data-hidden={hidden || undefined}>
        <Link href={back.href} className="pb-back"><span><Arrow /></span>{back.title}</Link>
        <b aria-hidden="true">{title}</b>
        {(previous || next) && (
          <div>
            {previous && <Link href={previous.href} aria-label={`Previous: ${previous.title}`} title={previous.title}><Arrow /></Link>}
            {next && <Link href={next.href} aria-label={`Next: ${next.title}`} title={next.title}><Arrow flip /></Link>}
          </div>
        )}
      </nav>
      <div ref={mark} className="h-28" style={{ marginBottom: "-7rem" }} aria-hidden="true" />
    </>
  );
}
