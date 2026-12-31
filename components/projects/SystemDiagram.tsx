"use client";

import { useInView } from "@/hooks/useInView";
import "./diagram.css";

export interface DiagramNode {
  name: string;
  note: string;
}

/** A system drawn as steps: parts appear in order, then a request runs along the links. */
export default function SystemDiagram({ steps, label }: { steps: DiagramNode[][]; label: string }) {
  const { ref, inView: seen } = useInView<HTMLDivElement>({ threshold: 0.35 });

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
                <p className="text-xs text-primary/65">{node.note}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
