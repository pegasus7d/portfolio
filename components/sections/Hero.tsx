"use client";

import { useRef, useCallback, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { SectionContinue } from "@/components/journey";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const ParticleBg = dynamic(
  () => import("@/components/particles/ParticleBg"),
  { ssr: false }
);

const RESULTS = [
  { value: "210 → 55 ms", label: "p99 lookup latency" },
  { value: "10", label: "enterprise customers" },
  { value: "104", label: "LLM tests, 5\u00a0providers" },
];

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const [spotlightVisible, setSpotlightVisible] = useState(false);
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const heroOpacity = useTransform(scrollY, [0, 560], [1, 0]);
  const heroScale = useTransform(scrollY, [0, 560], [1, 0.92]);

  const onMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (reduced || !spotlightRef.current || !sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      spotlightRef.current.style.left = `${e.clientX - rect.left}px`;
      spotlightRef.current.style.top = `${e.clientY - rect.top}px`;
      if (!spotlightVisible) setSpotlightVisible(true);
    },
    [reduced, spotlightVisible]
  );

  const onMouseLeave = useCallback(() => {
    setSpotlightVisible(false);
  }, []);

  return (
    <section
      id="intro"
      ref={sectionRef}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className="relative flex min-h-[calc(100svh-4rem)] flex-col items-center justify-center overflow-hidden px-4 sm:px-6"
    >
      <ParticleBg />

      {/* Cursor-follow spotlight */}
      <div
        ref={spotlightRef}
        className="cursor-spotlight hidden md:block"
        style={{ opacity: spotlightVisible ? 1 : 0 }}
        aria-hidden="true"
      />

      <motion.div
        style={reduced ? undefined : { opacity: heroOpacity, scale: heroScale }}
        className="relative z-10 w-full min-w-0 max-w-2xl text-center"
      >
        <h1
          className="rise text-gradient text-4xl font-bold sm:text-5xl lg:text-6xl"
          style={{ "--rise-from": "16px" } as CSSProperties}
        >
          Debayan Biswas
        </h1>
        <p
          className="rise mt-4 text-balance text-base text-foreground/75 sm:text-xl"
          style={{ "--rise-delay": "100ms" } as CSSProperties}
        >
          Backend engineer specialized in AI systems and integrations.
        </p>
        <div
          style={{ "--rise-delay": "180ms" } as CSSProperties}
          className="rise mt-10 flex flex-col items-stretch justify-center gap-4 sm:flex-row sm:items-center sm:gap-4"
        >
          <Link href="/#projects" className="btn-primary w-full justify-center sm:w-auto">
            <span className="relative z-10">View projects</span>
          </Link>
          <Link href="/#contact" className="btn-secondary w-full justify-center sm:w-auto">
            Contact
          </Link>
        </div>
        <dl
          className="rise mt-12 grid grid-cols-3 gap-4 sm:gap-8"
          style={{ "--rise-delay": "240ms" } as CSSProperties}
        >
          {RESULTS.map((r) => (
            <div key={r.label} className="flex flex-col-reverse">
              <dt className="mt-1 text-xs text-foreground/60 sm:text-sm">{r.label}</dt>
              <dd className="whitespace-nowrap text-base font-semibold sm:text-xl">{r.value}</dd>
            </div>
          ))}
        </dl>
      </motion.div>

      <div className="absolute bottom-6 left-1/2 z-10 flex w-[min(100%,28rem)] -translate-x-1/2 flex-col items-stretch gap-4 px-2">
        <SectionContinue
          cta="See how my path connects"
          toId="about"
          className="!mt-0 !border-t-0 !pt-0"
        />
      </div>
    </section>
  );
}
