"use client";

import { SectionWrapper } from "@/components/layout";
import { ChapterTitle } from "@/components/journey";
import Showcase from "@/components/play/Showcase";
import Playground from "@/components/play/Playground";
import ProjectCard from "@/components/projects/ProjectCard";
import type { ProjectMeta } from "@/lib/types";

interface ProjectsSectionProps {
  projects: ProjectMeta[];
}

export default function Projects({ projects }: ProjectsSectionProps) {
  return (
    <SectionWrapper id="projects">
      <ChapterTitle id="projects">Three to remember. They turn by themselves, or pick one.</ChapterTitle>
      <Showcase projects={projects} />

      <details className="more-work">
        <summary>See all {projects.length} projects</summary>
        <div className="mt-6 grid min-w-0 gap-6 md:grid-cols-2">
          {projects.map((project, i) => (
            <ProjectCard
              key={project.slug}
              lead={i === 0 || project.slug === "cimba"}
              project={project}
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
