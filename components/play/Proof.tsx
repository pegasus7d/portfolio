"use client";

import { useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useWhileInView } from "@/hooks/useInView";
import type { ProofItem } from "@/lib/types";
import "./play.css";

/** Results as a before/after switch. It flips to "after" by itself the first time it is seen. */
export default function Proof({ items }: { items: ProofItem[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [after, setAfter] = useState(false);
  const touched = useRef(false);

  useWhileInView(root, () => {
    const wait = setTimeout(() => { if (!touched.current) setAfter(true); }, 900);
    return () => clearTimeout(wait);
  }, { threshold: 0.6, once: true });
  const flip = (to: boolean) => { touched.current = true; setAfter(to); };

  return (
    <div className="pf" ref={root} data-after={after || undefined}>
      <div className="pl-tabs" role="group" aria-label="Compare before and after my change">
        <button type="button" aria-pressed={!after} onClick={() => flip(false)}>Before</button>
        <button type="button" aria-pressed={after} onClick={() => flip(true)}>After</button>
      </div>
      <dl>
        {items.map((item) => {
          const most = Math.max(item.before, item.after);
          return (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>
                <span className="pf-bar" style={{ "--a": item.before / most, "--b": item.after / most } as CSSProperties} aria-hidden="true"><i /></span>
                <span className="pf-value" data-show={!after || undefined}><span className="sr-only">Before: </span>{item.from}</span>
                <span className="pf-value" data-show={after || undefined}><span className="sr-only">After: </span>{item.to}</span>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
