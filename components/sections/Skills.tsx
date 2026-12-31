import { SectionWrapper } from "@/components/layout";
import { SectionContinue } from "@/components/journey";

const SKILL_GROUPS = [
  {
    label: "Programming Languages",
    items: ["Java", "Python", "Go", "TypeScript", "JavaScript", "C++"],
  },
  {
    label: "Frameworks & Libraries",
    items: [
      "REST APIs",
      "Microservices",
      "Distributed Systems",
      "System Design",
      "Event-Driven Workers",
      "WebSockets",
      "React",
      "Node.js",
      "ECharts",
      "Electron",
      "BullMQ",
      "Tailwind CSS",
    ],
  },
  {
    label: "Databases",
    items: ["PostgreSQL", "Redis", "SQL", "DuckDB", "MongoDB"],
  },
  {
    label: "Tools & Platforms",
    items: [
      "AWS",
      "Azure",
      "Docker",
      "Kubernetes",
      "CI/CD",
      "Git",
      "Linux",
      "DataDog",
    ],
  },
] as const;

export default function Skills() {
  return (
    <SectionWrapper id="skills">
      <h2 className="text-3xl font-bold sm:text-4xl">Skills</h2>

      <div className="mt-10 grid min-w-0 gap-6 sm:grid-cols-2">
        {SKILL_GROUPS.map((group) => (
          <div key={group.label} className="min-w-0 rounded-3xl bg-[var(--surface)]/60 p-6">
            <h3 className="text-xl font-semibold">{group.label}</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {group.items.map((skill) => (
                <li
                  key={skill}
                  className="rounded-full bg-white/[0.08] px-4 py-1 text-sm text-foreground/80"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <SectionContinue cta="See systems I designed" toId="graph" />
    </SectionWrapper>
  );
}
