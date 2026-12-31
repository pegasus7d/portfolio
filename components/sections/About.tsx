import { SectionWrapper } from "@/components/layout";
import { ChapterTitle } from "@/components/journey";
import Voyage from "@/components/play/Voyage";
import type { GraphData } from "@/lib/graph-types";

/** Oldest first: the order the boat sails in */
const PORTS = ["role:iit", "role:onelot", "role:ittiam", "role:cimba"];

export default function About({ overviewData }: { overviewData: GraphData }) {
  const jobs = PORTS.flatMap((id) => overviewData.nodes.filter((n) => n.id === id));
  return (
    <SectionWrapper id="about">
      <ChapterTitle id="about">The boat sails by itself. Drag it, or pick a port, to steer.</ChapterTitle>
      <Voyage jobs={jobs} />
    </SectionWrapper>
  );
}
