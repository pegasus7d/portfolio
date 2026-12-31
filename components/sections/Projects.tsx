"use client";

import { useEffect, useRef, useState } from "react";
import { SectionWrapper } from "@/components/layout";
import { SectionContinue } from "@/components/journey";
import Playground from "@/components/play/Playground";
import ProjectCard from "@/components/projects/ProjectCard";
import {
  HIGHLIGHT_PROJECT_EVENT,
  HIGHLIGHT_TECH_EVENT,
  type HighlightProjectDetail,
  type HighlightTechDetail,
} from "@/lib/journey";
import type { ProjectMeta } from "@/lib/types";

interface ProjectsSectionProps {
  projects: ProjectMeta[];
}

export default function Projects({ projects }: ProjectsSectionProps) {
  const [highlightSlugs, setHighlightSlugs] = useState<string[]>([]);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const arm = (slugs: string[]) => {
      if (clearTimer.current) clearTimeout(clearTimer.current);
      setHighlightSlugs(slugs);
      clearTimer.current = setTimeout(() => setHighlightSlugs([]), 5000);
    };
    const onP = (e: Event) => {
      const d = (e as CustomEvent<HighlightProjectDetail>).detail;
      if (d?.slug) arm([d.slug]);
    };
    const onT = (e: Event) => {
      const d = (e as CustomEvent<HighlightTechDetail>).detail;
      if (d?.matchingSlugs?.length) arm(d.matchingSlugs);
    };
    window.addEventListener(HIGHLIGHT_PROJECT_EVENT, onP);
    window.addEventListener(HIGHLIGHT_TECH_EVENT, onT);
    return () => {
      window.removeEventListener(HIGHLIGHT_PROJECT_EVENT, onP);
      window.removeEventListener(HIGHLIGHT_TECH_EVENT, onT);
      if (clearTimer.current) clearTimeout(clearTimer.current);
    };
  }, []);

  return (
    <SectionWrapper id="projects" staggerChildren>
      <h2 className="text-3xl font-bold sm:text-4xl">Projects</h2>
      <p className="mt-2 max-w-2xl text-base text-[var(--text-muted)]">
        Try them here. No sign-up, and nothing is really sent.
      </p>

      <Playground />

      <h3 className="mt-20 text-xl font-semibold">All projects</h3>

      <div className="mt-6 grid min-w-0 gap-6 md:grid-cols-2">
        {projects.map((project, i) => (
          <ProjectCard
            key={project.slug}
            lead={i === 0 || project.slug === "cimba"}
            project={project}
            highlighted={highlightSlugs.includes(project.slug)}
          />
        ))}
      </div>

      <p className="mt-6 text-center text-xs text-[var(--text-muted)]">
        The AI Video Studio film is real. The other pictures are illustrations, not screenshots.
      </p>

      <SectionContinue cta="Explore skills & stack" toId="skills" />
    </SectionWrapper>
  );
}
