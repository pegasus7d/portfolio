"use client";

import { useRef, useState } from "react";
import Choices from "@/components/ui/Choices";
import { useWhileInView } from "@/hooks/useInView";
import { useTimer } from "@/hooks/useTimer";
import type { ProofItem } from "@/lib/types";
import "./proof.css";

/** Results as a before/after switch. It flips to "after" by itself the first time it is seen. */
export default function Proof({ items }: { items: ProofItem[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [after, setAfter] = useState(false);
  const touched = useRef(false);
  const timer = useTimer();

  useWhileInView(
    root,
    () => {
      timer.once(900, () => {
        if (!touched.current) setAfter(true);
      });
      return timer.stop;
    },
    { threshold: 0.6, once: true },
  );
  const flip = (to: boolean) => {
    touched.current = true;
    setAfter(to);
  };

  return (
    <div className="pf" ref={root} data-after={after || undefined}>
      <Choices
        className="choices-tray pl-tabs"
        label="Compare before and after my change"
        names={["Before", "After"]}
        at={after ? 1 : 0}
        onPick={(i) => flip(i === 1)}
      />
      <dl>
        {items.map((item) => {
          const most = Math.max(item.before, item.after);
          return (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>
                <span
                  className="pf-bar"
                  style={{ "--a": item.before / most, "--b": item.after / most }}
                  aria-hidden="true"
                >
                  <i />
                </span>
                <span className="pf-value" data-show={!after || undefined}>
                  <span className="sr-only">Before: </span>
                  {item.from}
                </span>
                <span className="pf-value" data-show={after || undefined}>
                  <span className="sr-only">After: </span>
                  {item.to}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
