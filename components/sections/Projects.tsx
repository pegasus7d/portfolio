"use client";

import { useEffect, useRef, useState } from "react";
import { SectionWrapper } from "@/components/layout";
import { ChapterTitle } from "@/components/journey";
import Showcase from "@/components/play/Showcase";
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
  const [open, setOpen] = useState(false);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const arm = (slugs: string[]) => {
      if (clearTimer.current) clearTimeout(clearTimer.current);
      setOpen(true);
      setHighlightSlugs(slugs);
      clearTimer.current = setTimeout(() => setHighlightSlugs([]), 5000);
    };
    const onP = (e: Event) => {
      const d = (e as CustomEvent<HighlightProjectDetail>).detail;
      if (d.slug) arm([d.slug]);
    };
    const onT = (e: Event) => {
      const d = (e as CustomEvent<HighlightTechDetail>).detail;
      if (d.matchingSlugs.length) arm(d.matchingSlugs);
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
    <SectionWrapper id="projects">
      <ChapterTitle id="projects">Three to remember. They turn by themselves, or pick one.</ChapterTitle>
      <Showcase projects={projects} />

      <details className="more-work" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>See all {projects.length} projects</summary>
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
      </details>
      <details className="more-work">
        <summary>Play with all nine demos here</summary>
        <Playground />
      </details>
    </SectionWrapper>
  );
}
