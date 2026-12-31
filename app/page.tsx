import dynamic from "next/dynamic";
import Hero from "@/components/sections/Hero";
import Projects from "@/components/sections/Projects";
import Skills from "@/components/sections/Skills";
import HomeScrollBridge from "@/components/journey/HomeScrollBridge";
import {
  AboutChunkFallback,
  ContactChunkFallback,
  GraphChunkFallback,
} from "@/components/ui/ChunkFallbacks";
import OneWorld from "@/components/world/OneWorld";
import Safe from "@/components/ui/Safe";
import { getAllProjects } from "@/lib/content";
import { buildOverviewGraph } from "@/lib/graph";
import { getPersonSchema } from "@/lib/jsonld";

const About = dynamic(() => import("@/components/sections/About"), {
  loading: () => <AboutChunkFallback />,
});

const GraphSection = dynamic(() => import("@/components/graph/GraphSection"), {
  loading: () => <GraphChunkFallback />,
});

const Contact = dynamic(() => import("@/components/sections/Contact"), {
  loading: () => <ContactChunkFallback />,
});

export default function Home() {
  const projects = getAllProjects();
  const jsonLd = getPersonSchema();
  const overviewData = buildOverviewGraph();
  return (
    <>
      <HomeScrollBridge />
      <Safe><OneWorld /></Safe>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <Safe id="about" say="The chart of my career did not load"><About overviewData={overviewData} /></Safe>
      <Safe id="projects" say="My projects did not load"><Projects projects={projects} /></Safe>
      <Safe id="skills" say="The harbour of skills did not load"><Skills /></Safe>
      <Safe id="graph" say="The systems did not load"><GraphSection /></Safe>
      <Safe id="contact" say="You can still write to me at debayan.iitkgp@gmail.com"><Contact /></Safe>
    </>
  );
}
