import SectionWrapper from "@/components/layout/SectionWrapper";
import ChapterTitle from "@/components/journey/ChapterTitle";
import Voyage from "@/components/play/Voyage";
import type { GraphData } from "@/lib/graph-types";

/** Oldest first: the order the boat sails in */
const PORTS = ["role:iit", "role:onelot", "role:ittiam", "role:cimba"];

/** Lies over the last screen of the flight: the island seen from above is the first port on this chart */
export default function About({ overviewData }: { overviewData: GraphData }) {
  const jobs = PORTS.flatMap((id) => overviewData.nodes.filter((n) => n.id === id));
  return (
    <SectionWrapper id="about" className="relative motion-safe:-mt-[100svh]">
      <ChapterTitle id="about">The boat sails by itself. Drag it, or pick a port, to steer.</ChapterTitle>
      <Voyage jobs={jobs} />
    </SectionWrapper>
  );
}
