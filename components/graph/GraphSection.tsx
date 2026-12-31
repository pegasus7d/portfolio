import Link from "next/link";
import { ChapterTitle } from "@/components/journey";
import { SectionWrapper } from "@/components/layout";
import SystemFlow from "./SystemFlow";

export default function GraphSection() {
  return (
    <SectionWrapper id="graph">
      <ChapterTitle id="graph">Send something through a system I built. Then see what happens when it goes wrong.</ChapterTitle>
      <SystemFlow />
      <p className="mt-10 text-base text-[var(--text-muted)]">I also write about how I decide these things. <Link href="/blog" className="text-blue-400">Two short reads <span aria-hidden="true">&rarr;</span></Link></p>
    </SectionWrapper>
  );
}
