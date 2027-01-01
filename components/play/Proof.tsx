"use client";

import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import { useWhileInView } from "@/hooks/useInView";
import type { ProofItem } from "@/lib/types";
import "./proof.css";

/** The old time fills this much of its dial, so there is always room around it */
const DIAL = 0.75,
  /** And it takes this long to do so, in ms. The new one takes its true share of that, so it is done first. */
  LONG = 3000,
  /** Sheets in one row of a pile */
  ROW = 11;

/** One number as a picture. All have the same size, so the two beside each other can be compared. */
function Picture({ shows = "time", value, most }: { shows: ProofItem["shows"]; value: number; most: number }) {
  if (shows === "time")
    return (
      <svg viewBox="0 0 64 64" style={{ "--part": (value / most) * DIAL, "--long": `${(value / most) * LONG}ms` }}>
        <circle cx="32" cy="32" r="30" />
        <circle className="pf-slice" cx="32" cy="32" r="14" pathLength={1} />
        <path d="M25 33l5 5 10-11" />
      </svg>
    );
  // A hundred squares for a share or for waste, so the part that is missing is seen as well. Or one sheet for each file
  const sheets = shows === "count",
    [across, all] = sheets ? [ROW, most] : [10, 100],
    size = 60 / across;
  return (
    <svg viewBox="0 0 64 64" data-shows={shows}>
      {Array.from({ length: all }, (_, i) => (
        <rect
          key={i}
          className="pf-bit"
          data-on={i < value || undefined}
          x={2 + (i % across) * size}
          y={(sheets ? 48 : 56) - Math.floor(i / across) * (sheets ? 10 : size)}
          width={size - 1.5}
          height={sheets ? 8 : size - 1.5}
          rx="1"
        />
      ))}
    </svg>
  );
}

/**
 * Results, each as two pictures: how it is now, and how it was. Times set off together when they are seen, and the shorter one
 * is done first. A time is never a bar here: one that gets shorter looks like a loss, and one that grows like getting worse.
 */
export default function Proof({ items }: { items: ProofItem[] }) {
  const root = useRef<HTMLDivElement>(null);
  /** Goes up each time the clocks set off. Before the first time they are done already: without scripts that is all there is. */
  const [round, setRound] = useState(0);
  const start = () => setRound((n) => n + 1);
  useWhileInView(root, start, { threshold: 0.6, once: true });

  return (
    <div className="pf" ref={root} data-run={round > 0 || undefined}>
      <dl>
        {items.map(({ label, before, after, from, to, shows }) => (
          <div key={label}>
            <dt>{label}</dt>
            {(
              [
                ["Now", after, to],
                ["Before", before, from],
              ] as const
            ).map(([name, value, says]) => (
              <dd key={name} data-now={name === "Now" || undefined}>
                <span key={round} aria-hidden="true">
                  <Picture shows={shows} value={value} most={Math.max(before, after)} />
                </span>
                <p>
                  <small>{name} </small>
                  {says}
                </p>
              </dd>
            ))}
          </div>
        ))}
      </dl>
      <Button look="second" onClick={start}>
        Watch again
      </Button>
    </div>
  );
}
