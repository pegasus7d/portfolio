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
import "./project-card.css";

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
      className="pressable project-card"
      data-lead={lead || undefined}
    >
      <div
        ref={hang}
        onPointerMove={onPointerMove}
        onPointerLeave={() => leaning.current?.rest()}
        style={{ transform: FLAT }}
        className="card-glow box group"
      >
        <Lit round="card" />
        <div
          ref={picture}
          className="project-card-film"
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

        <div className="project-card-words">
          {project.featured && <span className="project-card-best">Featured</span>}

          <ViewTransition name={`project-${project.slug}`} share="morph" default="none">
            <h4>{project.title}</h4>
          </ViewTransition>

          <p className="project-card-sum">{project.summary}</p>

          {project.why && (
            <p className="why">
              <b>What it is good for</b>
              {project.why}
            </p>
          )}

          <div className="project-card-tags">
            {project.stack.slice(0, 5).map((tech) => (
              <span key={tech}>{tech}</span>
            ))}
          </div>

          <div className="project-card-more">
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
