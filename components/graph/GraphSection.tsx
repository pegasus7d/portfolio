import Link from "next/link";
import ChapterTitle from "@/components/journey/ChapterTitle";
import SectionWrapper from "@/components/layout/SectionWrapper";
import SystemFlow from "./SystemFlow";
import "@/components/world/world.css";
import "@/components/world/scene.css";

export default function GraphSection() {
  return (
    <SectionWrapper id="graph">
      <SystemFlow>
        <ChapterTitle id="graph">
          Send something through a system I built. Then see what happens when it goes wrong.
        </ChapterTitle>
      </SystemFlow>
      <p className="on-sea mt-10 text-base text-muted">
        {"I also write about how I decide these things. "}
        <Link href="/blog" className="text-link">
          Two short reads <span aria-hidden="true">&rarr;</span>
        </Link>
      </p>
      <i data-view="" aria-hidden="true" />
    </SectionWrapper>
  );
}
