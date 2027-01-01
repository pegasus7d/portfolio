import About from "@/components/sections/About";
import Contact from "@/components/sections/Contact";
import GraphSection from "@/components/graph/GraphSection";
import Hero from "@/components/sections/Hero";
import Projects from "@/components/sections/Projects";
import Skills from "@/components/sections/Skills";
import HomeScrollBridge from "@/components/journey/HomeScrollBridge";
import OneWorld from "@/components/world/OneWorld";
import Safe from "@/components/ui/Safe";
import { EMAIL } from "@/lib/address";
import { getAllProjects } from "@/lib/content";
import { getPersonSchema } from "@/lib/jsonld";

export default function Home() {
  const projects = getAllProjects();
  const jsonLd = getPersonSchema();
  return (
    <>
      <HomeScrollBridge />
      <Safe>
        <OneWorld />
      </Safe>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Hero />
      <Safe id="about" say="The chart of my career did not load">
        <About />
      </Safe>
      <Safe id="projects" say="My projects did not load">
        <Projects projects={projects} />
      </Safe>
      <Safe id="skills" say="The harbour of skills did not load">
        <Skills />
      </Safe>
      <Safe id="graph" say="The systems did not load">
        <GraphSection />
      </Safe>
      <Safe id="contact" say={`You can still write to me at ${EMAIL}`}>
        <Contact />
      </Safe>
    </>
  );
}
