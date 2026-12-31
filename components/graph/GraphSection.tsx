import { SectionContinue } from "@/components/journey";
import { SectionWrapper } from "@/components/layout";
import SystemFlow from "./SystemFlow";

export default function GraphSection() {
  return (
    <SectionWrapper id="graph">
      <h2 className="text-3xl font-bold sm:text-4xl">Architecture</h2>
      <p className="mt-2 text-base text-[var(--text-muted)]">Send something through a system I built. Then see what happens when it goes wrong.</p>
      <SystemFlow />
      <SectionContinue cta="Read my thinking" toId="blog" />
    </SectionWrapper>
  );
}
