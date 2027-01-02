import Link from "next/link";
import ChapterTitle from "@/components/journey/ChapterTitle";
import SectionWrapper from "@/components/layout/SectionWrapper";
import { LEADS } from "@/lib/links";
import SystemFlow from "./SystemFlow";
import "@/components/world/world.css";
import "@/components/world/scene.css";
import "./flow.css";

export default function GraphSection() {
  return (
    <SectionWrapper id="graph">
      <SystemFlow>
        <ChapterTitle id="graph">
          Send something through a system I worked on. Then see what happens when it goes wrong.
        </ChapterTitle>
      </SystemFlow>
      <p className="on-sea fl-more">
        {"I also write about how I decide these things. "}
        <Link href="/blog">
          {LEADS.blog} <span aria-hidden="true">&rarr;</span>
        </Link>
      </p>
      <i data-view="" aria-hidden="true" />
    </SectionWrapper>
  );
}
