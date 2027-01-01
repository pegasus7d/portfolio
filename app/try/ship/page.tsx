import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Demo from "@/components/demos";
import PageBar from "@/components/layout/PageBar";
import Story from "@/components/play/Story";
import SystemDiagram from "@/components/projects/SystemDiagram";
import SmallPicture from "@/components/ui/SmallPicture";
import { getProjectBySlug } from "@/lib/content";
import { itemAt } from "@/lib/list";
import type { Filled } from "@/lib/list";
import "./look.css";

/** Only for choosing: nothing links here and search engines stay away. It goes when one look is chosen. */
export const metadata: Metadata = { title: "Three looks for a project page", robots: { index: false, follow: false } };

const SLUG = "integrations";
/** The pictures of a look: wide, upright for phones, and one for browsers without AVIF. Written in full, so `bun run dead` sees what is used. */
interface Look {
  name: string;
  seen: string;
  wide: string;
  tall: string;
  old: string;
  high: number;
}
const LOOKS: Filled<Look> = [
  {
    name: "On deck",
    high: 900,
    wide: "/world/integrations-deck-wide-1440.avif 1440w, /world/integrations-deck-wide-2880.avif 2880w",
    tall: "/world/integrations-deck-tall-390.avif 390w, /world/integrations-deck-tall-780.avif 780w",
    old: "/world/integrations-deck-wide-1440.webp",
    seen: "The deck of the Integrations ship at night. Small lamps hang from the mast to every side, and a lantern stands on the cargo. The lighthouse shines behind the wheelhouse.",
  },
  {
    name: "Wheelhouse",
    high: 900,
    wide: "/world/integrations-wheelhouse-wide-1440.avif 1440w, /world/integrations-wheelhouse-wide-2880.avif 2880w",
    tall: "/world/integrations-wheelhouse-tall-390.avif 390w, /world/integrations-wheelhouse-tall-780.avif 780w",
    old: "/world/integrations-wheelhouse-wide-1440.webp",
    seen: "Inside the wheelhouse of the Integrations ship. A lamp lights the chart table, and the lighthouse shines through the wet window.",
  },
  {
    name: "At the rail",
    high: 600,
    wide: "/world/integrations-rail-wide-1440.avif 1440w, /world/integrations-rail-wide-2880.avif 2880w",
    tall: "/world/integrations-rail-tall-390.avif 390w, /world/integrations-rail-tall-780.avif 780w",
    old: "/world/integrations-rail-wide-1440.webp",
    seen: "A storm lantern on the rail of the Integrations ship. The harbour and the lighthouse lie soft behind it.",
  },
];

/** One still picture. The light that moves lies on top of it, and is only CSS. */
const View = ({ seen, wide, tall, old, high }: Look) => (
  <picture className="sh-view">
    <source media="(max-width: 1023px)" type="image/avif" srcSet={tall} sizes="100vw" />
    <source type="image/avif" srcSet={wide} sizes="100vw" />
    <SmallPicture loading="eager" src={old} alt={seen} width={1440} height={high} fetchPriority="high" />
  </picture>
);

export default async function TryShip({ searchParams }: { searchParams: Promise<{ look?: string | string[] }> }) {
  const { look } = await searchParams,
    project = (await getProjectBySlug(SLUG)) ?? notFound();
  const at = Math.min(LOOKS.length, Math.max(1, Number(look) || 1)) - 1,
    chosen = itemAt(LOOKS, at);
  const short = project.html.slice(0, Math.max(0, project.html.search(/<h2[^>]*>Problem/)));

  return (
    <article className={`sh sh-${at + 1}`}>
      <div className="sh-scene">
        <View {...chosen} />
        <i className="sh-flame" aria-hidden="true" />
        <i className="sh-lamp" aria-hidden="true" />
      </div>
      <div className="sh-room" aria-hidden="true" />
      <div className="sticky top-20 z-bar mx-auto h-14 w-full max-w-5xl px-4 sm:px-6">
        <PageBar back={{ href: "/#skills", title: "Harbour" }} title={project.title} />
      </div>
      <header className="sh-words">
        <h1 className="text-4xl font-bold sm:text-5xl">{project.title}</h1>
        <p className="mt-4 text-xl">{project.summary}</p>
        {project.why && (
          <p className="why mt-6 text-base">
            <b>Why it matters</b>
            {project.why}
          </p>
        )}
        <ul className="mt-6 flex flex-wrap gap-2">
          {project.stack.map((tech) => (
            <li key={tech} className="sh-chip">
              {tech}
            </li>
          ))}
        </ul>
      </header>
      <div className="sh-below">
        <section aria-label={`Try ${project.title}`}>
          <Demo slug={SLUG} />
        </section>
        {project.story && (
          <section aria-label="The story in short">
            <Story lines={project.story} />
          </section>
        )}
        {project.diagram && (
          <section>
            <h2 className="mb-4 text-xl font-semibold">How it works</h2>
            <SystemDiagram steps={project.diagram} label={`How ${project.title} works`} />
          </section>
        )}
        <div className="prose-custom max-w-3xl" dangerouslySetInnerHTML={{ __html: short }} />
      </div>
      <nav className="sh-choose" aria-label="Looks to choose from">
        {LOOKS.map(({ name }, i) => (
          <Link key={name} href={`/try/ship?look=${i + 1}`} aria-current={i === at ? "page" : undefined}>
            {i + 1}. {name}
          </Link>
        ))}
      </nav>
    </article>
  );
}
