import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import PageBar from "@/components/layout/PageBar";
import Aboard from "@/components/projects/Aboard";
import Apps from "@/components/projects/Apps";
import FirstWords from "@/components/projects/FirstWords";
import SystemDiagram from "@/components/projects/SystemDiagram";
import Demo, { SkillsDemo } from "@/components/demos";
import { hasDemo } from "@/components/demos/slugs";
import Fold from "@/components/ui/Fold";
import Chapters from "@/components/play/Chapters";
import Proof from "@/components/play/Proof";
import Story from "@/components/play/Story";
import FilmStory from "@/components/story";
import { getAllProjects, getProjectBySlug, getProjectSlugs } from "@/lib/content";
import { shared } from "@/lib/site";
import "./project.css";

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

  return shared({ title: project.title, description: project.summary, path: `/projects/${slug}`, type: "article" });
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
    <article className="page-room project">
      <Aboard slug={slug} />
      <div className="page project-bar">
        <PageBar
          back={{ href: "/#skills", title: "Harbour" }}
          title={project.title}
          previous={previous && { href: `/projects/${previous.slug}`, title: previous.title }}
          next={next && { href: `/projects/${next.slug}`, title: next.title }}
        />
      </div>
      <div className="page">
        <FirstWords project={project} />
      </div>

      {hasDemo(slug) && !project.video && (
        <section aria-label={`Try ${project.title}`} className="page project-part">
          <Demo slug={slug} />
          {slug === "integrations" && <Apps />}
        </section>
      )}

      <div className="page">
        {project.story && (
          <section className="project-part" aria-label="The story in short">
            <Story lines={project.story} />
          </section>
        )}

        {project.proof && (
          <section className="project-part">
            <h2>What changed</h2>
            <Proof items={project.proof} />
          </section>
        )}

        {slug === "cimba" && (
          <section className="project-part" data-new="">
            <h2>The story so far</h2>
            <Chapters />
          </section>
        )}

        {slug === "cimba" && (
          <section id="skills" className="project-part" data-new="">
            <h2>Skills I wrote for Claude Code</h2>
            <SkillsDemo />
          </section>
        )}

        {project.diagram && (
          <section className="project-part">
            <h2>How it works</h2>
            <SystemDiagram steps={project.diagram} label={`How ${project.title} works`} />
          </section>
        )}
      </div>

      {project.video && <FilmStory />}

      <div className="page">
        {project.video && (
          <figure id="film" className="project-part">
            <video
              controls
              preload="none"
              playsInline
              poster={project.video.poster}
              src={project.video.src}
              className="project-film"
            />
            <figcaption>{project.video.caption}</figcaption>
          </figure>
        )}
      </div>

      {project.video && (
        <section aria-labelledby="try" className="page project-part" data-new="">
          <h2 id="try">Now try to break it</h2>
          <Demo slug={slug} />
        </section>
      )}

      <div className="page">
        <div className="prose-custom project-short" dangerouslySetInnerHTML={{ __html: short }} />
        {long && (
          <Fold look="words" title="Read the full story" className="project-long">
            <div className="prose-custom" dangerouslySetInnerHTML={{ __html: long }} />
          </Fold>
        )}

        {next && (
          <Link href={`/projects/${next.slug}`} className="pressable card-glow group project-next">
            <span>
              Next project
              <b>{next.title}</b>
              <small>{next.summary}</small>
            </span>
            <span className="card-arrow" aria-hidden="true">
              &rarr;
            </span>
          </Link>
        )}
      </div>
    </article>
  );
}
