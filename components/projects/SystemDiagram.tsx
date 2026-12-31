"use client";

import { useEffect, useRef, useState } from "react";
import "./diagram.css";

export interface DiagramNode {
  name: string;
  note: string;
}

/** A system drawn as steps: parts appear in order, then a request runs along the links. */
export default function SystemDiagram({ steps, label }: { steps: DiagramNode[][]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="sd" data-on={seen || undefined} role="group" aria-label={label}>
      {steps.map((nodes, i) => (
        <div key={nodes[0].name} className="sd-step" style={{ "--i": i } as React.CSSProperties}>
          {i > 0 && (
            <span className="sd-link" aria-hidden="true">
              <i />
            </span>
          )}
          <div className="sd-nodes">
            {nodes.map((node) => (
              <div key={node.name} className="sd-node">
                <p className="text-sm font-semibold">{node.name}</p>
                <p className="text-xs text-foreground/65">{node.note}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
