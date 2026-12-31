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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <About overviewData={overviewData} />
      <Projects projects={projects} />
      <Skills />
      <GraphSection />
      <Contact />
    </>
  );
}
