/// <reference types="react/canary" />
import { ViewTransition } from "react";
import Button from "@/components/ui/Button";
import { GithubIcon } from "@/components/icons";
import type { ProjectMeta } from "@/lib/types";
import "@/components/ui/scene.css";
import "./aboard.css";

/** What a project is, in a few words. They lie on the picture from Aboard.tsx, on its quiet water. */
export default function FirstWords({ project }: { project: ProjectMeta }) {
  return (
    <header className="sn-words ab-words">
      <ViewTransition name={`project-${project.slug}`} share="morph" default="none">
        <h1>{project.title}</h1>
      </ViewTransition>
      <p className="ab-sum">{project.summary}</p>
      {project.why && (
        <p className="why">
          <b>What it is good for</b>
          {project.why}
        </p>
      )}
      <div className="ab-chips">
        {project.stack.map((tech) => (
          <span key={tech}>{tech}</span>
        ))}
      </div>
      {project.repo && (
        <Button look="second" href={project.repo} target="_blank" rel="noopener noreferrer">
          <GithubIcon size={16} />
          View on GitHub
        </Button>
      )}
    </header>
  );
}
