"use client";

/// <reference types="react/canary" />
import dynamic from "next/dynamic";
import Link from "next/link";
import { ViewTransition, type PointerEvent } from "react";
import { motion, useMotionTemplate, useSpring } from "framer-motion";
import { useInView } from "@/hooks/useInView";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { hasDemo } from "@/components/demos/slugs";
import type { ProjectMeta } from "@/lib/types";

interface ProjectCardProps {
  project: ProjectMeta;
  /** Pulsed when linked from the career graph or system map */
  highlighted?: boolean;
  /** The first card spans the full row */
  lead?: boolean;
}

const ProjectScene = dynamic(() => import("@/components/stageshow/ProjectScene"), { ssr: false });

const TILT_DEG = 3;
const SPRING = { stiffness: 260, damping: 28 };

export default function ProjectCard({ project, highlighted, lead }: ProjectCardProps) {
  const reduced = useReducedMotion();
  // Inside a closed fold nothing is near, so the pictures and their logos wait until it opens
  const { ref: picture, inView: near } = useInView<HTMLDivElement>({ threshold: 0, rootMargin: "600px 0px" });
  const rotateX = useSpring(0, SPRING);
  const rotateY = useSpring(0, SPRING);
  const lift = useSpring(0, SPRING);
  const transform = useMotionTemplate`perspective(1000px) translateY(${lift}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    // imperative: follows the pointer many times a second, and only this card's glow uses it
    card.style.setProperty("--mouse-x", `${x * 100}%`);
    // imperative: the same pointer, up and down
    card.style.setProperty("--mouse-y", `${y * 100}%`);
    if (reduced) return;
    rotateX.set((0.5 - y) * 2 * TILT_DEG);
    rotateY.set((x - 0.5) * 2 * TILT_DEG);
    lift.set(-4);
  };

  const onPointerLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    lift.set(0);
  };

  return (
    <Link
      href={`/projects/${project.slug}`}
      data-project-slug={project.slug}
      className={[
        "pressable block h-full rounded-3xl",
        lead ? "md:col-span-2" : "",
        highlighted
          ? "ring-2 ring-[var(--accent)]/90 ring-offset-2 ring-offset-[var(--bg)] shadow-[0_0_36px_-6px_rgba(59,130,246,0.5)]"
          : "",
      ].join(" ")}
    >
      <motion.div
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        style={{ transform }}
        className="card-glow group flex h-full min-w-0 flex-col rounded-3xl"
      >
        <div
          ref={picture}
          className={`h-60 overflow-hidden rounded-t-3xl bg-[var(--panel)] bg-cover bg-center ${lead ? "md:h-80" : ""}`}
          // Something to see before the animation has loaded
          style={project.video ? { backgroundImage: "url(/videos/lighthouse-loop.jpg)" } : undefined}
          aria-hidden="true"
        >
          {near && <ProjectScene slug={project.slug} />}
        </div>

        <div className="flex flex-1 flex-col p-6">
        {project.featured && (
          <span className="mb-4 self-start rounded-full bg-[var(--accent)]/15 px-2 py-1 text-xs font-semibold text-blue-300">
            Featured
          </span>
        )}

        <ViewTransition name={`project-${project.slug}`} share="morph" default="none">
          <h4 className="w-fit text-xl font-semibold">{project.title}</h4>
        </ViewTransition>

        <p className="mt-2 text-sm text-foreground/60">{project.summary}</p>

        {project.why && <p className="why mt-4 text-base text-foreground"><b>Why it matters</b>{project.why}</p>}

        <div className="mt-4 flex flex-wrap gap-2">
          {project.stack.slice(0, 5).map((tech) => (
            <span
              key={tech}
              className="rounded-full bg-white/[0.06] px-2 py-1 text-xs text-foreground/70"
            >
              {tech}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center gap-1 pt-6 text-sm text-blue-400">
          <span>{hasDemo(project.slug) ? "Try the demo" : "Read case study"}</span>
          <span aria-hidden="true" className="card-arrow">
            &rarr;
          </span>
        </div>
        </div>
      </motion.div>
    </Link>
  );
}
