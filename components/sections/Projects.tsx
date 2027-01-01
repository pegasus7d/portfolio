"use client";

import dynamic from "next/dynamic";
import SectionWrapper from "@/components/layout/SectionWrapper";
import ChapterTitle from "@/components/journey/ChapterTitle";
import Showcase from "@/components/play/Showcase";
import ProjectCard from "@/components/projects/ProjectCard";
import { again } from "@/components/ui/again";
import Safe from "@/components/ui/Safe";
import { useInView } from "@/hooks/useInView";
import type { ProjectMeta } from "@/lib/types";
import "@/components/ui/fold.css";

// Folded away, so it loads when a reader comes near it and is ready before they can open it
const Playground = dynamic(() => again(() => import("@/components/play/Playground")), { ssr: false });

interface ProjectsSectionProps {
  projects: ProjectMeta[];
}

export default function Projects({ projects }: ProjectsSectionProps) {
  const { ref: demos, inView: nearDemos } = useInView<HTMLDetailsElement>({ threshold: 0, rootMargin: "800px 0px" });

  return (
    <SectionWrapper id="projects">
      <Showcase projects={projects}>
        <ChapterTitle id="projects">Three to remember. They turn by themselves, or pick one.</ChapterTitle>
      </Showcase>

      <details className="fold more-work">
        <summary>See all {projects.length} projects</summary>
        <div className="mt-6 grid min-w-0 gap-6 md:grid-cols-2">
          {projects.map((project, i) => (
            <ProjectCard key={project.slug} lead={i === 0 || project.slug === "cimba"} project={project} />
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-muted">
          The AI Video Studio film is real. The other pictures are illustrations, not screenshots.
        </p>
      </details>
      <details className="fold more-work" ref={demos}>
        <summary>Play with all nine demos here</summary>
        {nearDemos && (
          <Safe room="all-demos" say="The demos stopped working">
            <Playground />
          </Safe>
        )}
      </details>
    </SectionWrapper>
  );
}
