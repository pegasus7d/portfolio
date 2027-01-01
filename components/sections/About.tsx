import SectionWrapper from "@/components/layout/SectionWrapper";
import ChapterTitle from "@/components/journey/ChapterTitle";
import Voyage from "@/components/play/Voyage";
import { JOBS } from "@/lib/jobs";

/** Lies over the last screen of the flight: the island seen from above is the first port on this chart */
export default function About() {
  return (
    <SectionWrapper id="about" className="relative motion-safe:-mt-[100svh]">
      <Voyage jobs={JOBS}>
        <ChapterTitle id="about">The boat sails by itself. Drag it, or pick a port, to steer.</ChapterTitle>
      </Voyage>
    </SectionWrapper>
  );
}
