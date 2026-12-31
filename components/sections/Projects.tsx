"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { SectionWrapper } from "@/components/layout";
import { ChapterTitle } from "@/components/journey";
import Showcase from "@/components/play/Showcase";
import ProjectCard from "@/components/projects/ProjectCard";
import { useInView } from "@/hooks/useInView";
import {
  HIGHLIGHT_PROJECT_EVENT,
  HIGHLIGHT_TECH_EVENT,
  type HighlightProjectDetail,
  type HighlightTechDetail,
} from "@/lib/journey";
import type { ProjectMeta } from "@/lib/types";

// Folded away, so it loads when a reader comes near it and is ready before they can open it
const Playground = dynamic(() => import("@/components/play/Playground"), { ssr: false });

interface ProjectsSectionProps {
  projects: ProjectMeta[];
}

export default function Projects({ projects }: ProjectsSectionProps) {
  const [highlightSlugs, setHighlightSlugs] = useState<string[]>([]);
  const all = useRef<HTMLDetailsElement>(null);
  const { ref: demos, inView: nearDemos } = useInView<HTMLDetailsElement>({ threshold: 0, rootMargin: "800px 0px" });
  const clearTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const arm = (slugs: string[]) => {
      if (clearTimer.current) clearTimeout(clearTimer.current);
      if (all.current) all.current.open = true;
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

      <details className="more-work" ref={all}>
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
      <details className="more-work" ref={demos}>
        <summary>Play with all nine demos here</summary>
        {nearDemos && <Playground />}
      </details>
    </SectionWrapper>
  );
}
