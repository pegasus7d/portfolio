import type { GraphNode } from "@/lib/graph-types";

const ORDER = ["role:cimba", "role:ittiam", "role:onelot"];

/** The same roles as the career graph, readable without clicking anything. */
export default function Experience({ nodes }: { nodes: GraphNode[] }) {
  const roles = ORDER.flatMap((id) => nodes.filter((n) => n.id === id));

  return (
    <div className="mt-16">
      <h3 className="text-xl font-semibold">Experience</h3>
      <ol className="mt-6 space-y-6">
        {roles.map((role) => (
          <li
            key={role.id}
            className="rounded-3xl bg-[var(--surface)]/60 p-6 md:grid md:grid-cols-[14rem_1fr] md:gap-8"
          >
            <div>
              <p className="text-base font-semibold">{role.company}</p>
              <p className="text-sm text-foreground/75">{role.jobTitle}</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{role.period}</p>
            </div>
            <div className="mt-4 md:mt-0">
              <p className="text-base">{role.impact}</p>
              <ul className="mt-4 list-disc space-y-2 pl-4 text-sm text-foreground/70">
                {role.highlights?.slice(0, 3).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
