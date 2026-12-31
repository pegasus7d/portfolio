import { SectionWrapper } from "@/components/layout";
import { ChapterTitle } from "@/components/journey";
import SkillHarbour from "@/components/harbour/SkillHarbour";
import CompareSkills from "@/components/harbour/CompareSkills";
import { getAllProjects } from "@/lib/content";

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

/** Skills whose project tag is worded differently, or that the project page describes in words */
const ALSO: Record<string, string[]> = {
  Go: ["intentflow"], "REST APIs": ["usage-insights", "intentflow"], React: ["cimba"], Docker: ["distributed-encode"],
  "Distributed Systems": ["distributed-encode"], "Event-Driven Workers": ["distributed-encode", "ai-video-studio"], "CI/CD": ["ask-cimba-tests", "intentflow"],
  Azure: ["usage-insights"], Kubernetes: ["distributed-encode"], SQL: ["cimba"], "System Design": ["intentflow", "distributed-encode"],
};

export default function Skills() {
  const projects = getAllProjects();
  const used = Object.fromEntries(
    SKILL_GROUPS.flatMap((g) => [...g.items]).map((skill) => [
      skill,
      projects
        .filter((p) => p.stack.includes(skill) || ALSO[skill]?.includes(p.slug))
        .map((p) => p.slug),
    ]),
  );
  const groups = SKILL_GROUPS.map((g) => ({ label: g.label, items: g.items }));
  const list = projects.map(({ slug, title }) => ({ slug, title }));
  // On my own computer both versions can be compared; visitors only get the harbour
  const Skillful = process.env.NODE_ENV === "development" ? CompareSkills : SkillHarbour;
  return (
    <SectionWrapper id="skills">
      <ChapterTitle id="skills">Say what you need. The projects that used it sail in, best match first.</ChapterTitle>
      <Skillful groups={groups} projects={list} used={used} />
    </SectionWrapper>
  );
}
