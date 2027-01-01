"use client";

/// <reference types="react/canary" />
import dynamic from "next/dynamic";
import Link from "next/link";
import { ViewTransition, useCallback, useRef } from "react";
import type { PointerEvent } from "react";
import Safe from "@/components/ui/Safe";
import Lit from "@/components/world/Lit";
import { useInView } from "@/hooks/useInView";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { hasDemo } from "@/components/demos/slugs";
import type { ProjectMeta } from "@/lib/types";
import { FLAT, tilt } from "./tilt";
import "@/components/world/boxes.css";

interface ProjectCardProps {
  project: ProjectMeta;
  /** The first card spans the full row */
  lead?: boolean;
}

const ProjectScene = dynamic(() => import("@/components/stageshow/ProjectScene"), { ssr: false });

export default function ProjectCard({ project, lead }: ProjectCardProps) {
  const reduced = useReducedMotion();
  // Inside a closed fold nothing is near, so the pictures and their logos wait until it opens
  const { ref: picture, inView: near } = useInView<HTMLDivElement>({ threshold: 0, rootMargin: "600px 0px" });
  const leaning = useRef<ReturnType<typeof tilt>>(undefined);
  const hang = useCallback((card: HTMLDivElement) => {
    const { stop } = (leaning.current = tilt(card));
    return stop;
  }, []);

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget;
    const rect = box.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    // imperative: follows the pointer many times a second, and only this card's glow uses it
    box.style.setProperty("--mouse-x", `${x * 100}%`);
    // imperative: the same pointer, up and down
    box.style.setProperty("--mouse-y", `${y * 100}%`);
    if (reduced) return;
    leaning.current?.lean(x, y);
  };

  return (
    <Link
      href={`/projects/${project.slug}`}
      data-project-slug={project.slug}
      className={`pressable block h-full rounded-card ${lead ? "md:col-span-2" : ""}`}
    >
      <div
        ref={hang}
        onPointerMove={onPointerMove}
        onPointerLeave={() => leaning.current?.rest()}
        style={{ transform: FLAT }}
        className="card-glow box group flex h-full min-w-0 flex-col rounded-card"
      >
        <Lit round="card" />
        <div
          ref={picture}
          className={`h-60 overflow-hidden rounded-t-card bg-cover bg-center ${lead ? "md:h-80" : ""}`}
          // Something to see before the animation has loaded
          style={project.video ? { backgroundImage: "url(/videos/lighthouse-loop.webp)" } : undefined}
          aria-hidden="true"
        >
          {near && (
            <Safe>
              <ProjectScene slug={project.slug} />
            </Safe>
          )}
        </div>

        <div className="flex flex-1 flex-col p-6">
          {project.featured && (
            <span className="mb-4 self-start rounded-full bg-accent/15 px-2 py-1 text-xs font-semibold text-link-soft">
              Featured
            </span>
          )}

          <ViewTransition name={`project-${project.slug}`} share="morph" default="none">
            <h4 className="w-fit text-xl font-semibold">{project.title}</h4>
          </ViewTransition>

          <p className="mt-2 text-sm text-primary/60">{project.summary}</p>

          {project.why && (
            <p className="why mt-4 text-base text-primary">
              <b>Why it matters</b>
              {project.why}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {project.stack.slice(0, 5).map((tech) => (
              <span key={tech} className="rounded-full bg-fill px-2 py-1 text-xs text-primary/70">
                {tech}
              </span>
            ))}
          </div>

          <div className="mt-auto flex items-center gap-1 pt-6 text-sm text-link">
            <span>{hasDemo(project.slug) ? "Try the demo" : "Read case study"}</span>
            <span aria-hidden="true" className="card-arrow">
              &rarr;
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
