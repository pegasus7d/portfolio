/// <reference types="react/canary" />
import { ViewTransition } from "react";
import { GithubIcon } from "@/components/icons";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import PageBar from "@/components/layout/PageBar";
import SystemDiagram from "@/components/projects/SystemDiagram";
import Demo from "@/components/demos";
import Guided from "@/components/demos/Guided";
import ClaudeSkills from "@/components/demos/ClaudeSkills";
import { hasDemo } from "@/components/demos/slugs";
import Chapters from "@/components/play/Chapters";
import Proof from "@/components/play/Proof";
import Story from "@/components/play/Story";
import LazyScene from "@/components/stageshow/LazyScene";
import FilmStory from "@/components/story/FilmStory";
import { getAllProjects, getProjectBySlug, getProjectSlugs } from "@/lib/content";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getProjectSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Project Not Found" };

  return {
    title: project.title,
    description: project.summary,
    openGraph: { title: `${project.title} | Debayan Biswas`, description: project.summary, type: "article", images: ["/opengraph-image"] },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();

  // The long version starts after the results and stays folded until someone wants it
  const cut = project.html.search(/<h2[^>]*>(Problem|What I built)/);
  const [short, long] = cut > 0 ? [project.html.slice(0, cut), project.html.slice(cut)] : [project.html, ""];

  const all = getAllProjects();
  const at = all.findIndex((p) => p.slug === slug);
  const next = all[(at + 1) % all.length];
  const previous = all[(at - 1 + all.length) % all.length];

  return (
    <article className="pb-20 pt-6 sm:pb-24 md:pb-32">
      <div className="sticky top-20 z-30 mx-auto h-14 w-full max-w-5xl px-4 sm:px-6">
      <PageBar
        back={{ href: "/#projects", title: "Projects" }}
        title={project.title}
        previous={{ href: `/projects/${previous.slug}`, title: previous.title }}
        next={{ href: `/projects/${next.slug}`, title: next.title }}
      />
      </div>
      <div className="mx-auto w-full min-w-0 max-w-5xl px-4 sm:px-6">

      <header className="mt-10">
        <ViewTransition name={`project-${project.slug}`} share="morph" default="none">
          <h1 className="w-fit text-4xl font-bold sm:text-5xl">{project.title}</h1>
        </ViewTransition>
        <p className="mt-4 max-w-2xl text-balance text-xl text-foreground/80">{project.summary}</p>
        {project.why && <p className="why mt-6 max-w-2xl text-balance text-base text-foreground"><b>Why it matters</b>{project.why}</p>}
        <div className="mt-6 flex flex-wrap gap-2">
          {project.stack.map((tech) => (
            <span
              key={tech}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs text-[var(--text-muted)]"
            >
              {tech}
            </span>
          ))}
        </div>
        {project.repo && (
          <a
            href={project.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary mt-6"
          >
            <GithubIcon size={16} />
            View on GitHub
          </a>
        )}
      </header>

      {/* The encode diagram already shows the queue and its workers */}
      {!project.video && !hasDemo(slug) && slug !== "distributed-encode" && (
        <div className="mt-10">
          <LazyScene slug={project.slug} />
        </div>
      )}
      </div>

      {hasDemo(slug) && !project.video && (
        <section aria-label={`Try ${project.title}`} className="mx-auto mt-10 w-full max-w-5xl px-4 sm:px-6">
          <Demo slug={slug} />
        </section>
      )}

      <div className="mx-auto w-full min-w-0 max-w-5xl px-4 sm:px-6">

      {project.story && (
        <section className="mt-10" aria-label="The story in short">
          <Story lines={project.story} />
        </section>
      )}

      {project.proof && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-semibold">What changed</h2>
          <Proof items={project.proof} />
        </section>
      )}

      {slug === "cimba" && (
        <section className="mt-16">
          <h2 className="mb-4 text-xl font-semibold">The story so far</h2>
          <Chapters />
        </section>
      )}

      {slug === "cimba" && (
        <section id="skills" className="mt-16 scroll-mt-24">
          <h2 className="mb-4 text-xl font-semibold">Skills I wrote for Claude Code</h2>
          <Guided tour="skills"><ClaudeSkills /></Guided>
        </section>
      )}

      {project.diagram && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-semibold">How it works</h2>
          <SystemDiagram steps={project.diagram} label={`How ${project.title} works`} />
        </section>
      )}
      </div>

      {project.video && <FilmStory />}

      <div className="mx-auto w-full min-w-0 max-w-5xl px-4 sm:px-6">
      {project.video && (
        <figure id="film" className="mt-10 scroll-mt-24">
          <video
            controls
            preload="none"
            playsInline
            poster={project.video.poster}
            src={project.video.src}
            className="aspect-video w-full rounded-3xl bg-black"
          />
          <figcaption className="mt-4 text-center text-xs text-[var(--text-muted)]">
            {project.video.caption}
          </figcaption>
        </figure>
      )}
      </div>

      {project.video && (
        <section aria-labelledby="try" className="mx-auto mt-16 w-full max-w-5xl px-4 sm:px-6">
          <h2 id="try" className="mb-4 text-xl font-semibold">Now try to break it</h2>
          <Demo slug={slug} />
        </section>
      )}

      <div className="mx-auto w-full min-w-0 max-w-5xl px-4 sm:px-6">

      <div
        className="prose-custom mt-10 max-w-3xl"
        dangerouslySetInnerHTML={{ __html: short }}
      />
      {long && (
        <details className="full-story mt-6">
          <summary>Read the full story</summary>
          <div className="prose-custom mt-4 max-w-3xl" dangerouslySetInnerHTML={{ __html: long }} />
        </details>
      )}

      <Link
        href={`/projects/${next.slug}`}
        className="pressable card-glow group mt-16 flex items-center justify-between gap-6 rounded-3xl p-6"
      >
        <span className="min-w-0">
          <span className="block text-sm text-[var(--text-muted)]">Next project</span>
          <span className="mt-1 block text-xl font-semibold">{next.title}</span>
          <span className="mt-1 block text-sm text-foreground/65">{next.summary}</span>
        </span>
        <span className="card-arrow text-blue-400" aria-hidden="true">
          &rarr;
        </span>
      </Link>
      </div>
    </article>
  );
}
