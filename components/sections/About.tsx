import { SectionWrapper } from "@/components/layout";
import { SectionContinue } from "@/components/journey";
import Voyage from "@/components/play/Voyage";
import type { GraphData } from "@/lib/graph-types";

/** Oldest first: the order the boat sails in */
const PORTS = ["role:iit", "role:onelot", "role:ittiam", "role:cimba"];

export default function About({ overviewData }: { overviewData: GraphData }) {
  const jobs = PORTS.flatMap((id) => overviewData.nodes.filter((n) => n.id === id));
  return (
    <SectionWrapper id="about">
      <h2 className="text-3xl font-bold sm:text-4xl">My voyage so far</h2>
      <p className="mt-2 max-w-2xl text-base text-[var(--text-muted)]">
        Drag the boat, or pick a port. Every stop has something to try.
      </p>
      <Voyage jobs={jobs} />
      <SectionContinue cta="See projects I built" toId="projects" />
    </SectionWrapper>
  );
}
