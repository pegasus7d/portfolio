"use client";

import type { CSSProperties } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const LighthouseScene = dynamic(() => import("@/components/lighthouse/LighthouseScene"), { ssr: false });

const RESULTS = [
  { value: "210 → 55 ms", label: "p99 lookup latency" },
  { value: "10", label: "enterprise customers" },
  { value: "104", label: "LLM tests, 5\u00a0providers" },
];

export default function Hero() {
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const opacity = useTransform(scrollY, [0, 560], [1, 0]);
  const y = useTransform(scrollY, [0, 560], [0, -80]);

  return (
    <section
      id="intro"
      className="relative -mt-16 flex min-h-[100svh] flex-col overflow-hidden px-4 pt-28 sm:px-6 md:justify-center md:pt-16"
    >
      <LighthouseScene />
      <div
        className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent"
        aria-hidden="true"
      />

      <motion.div style={reduced ? undefined : { opacity, y }} className="relative mx-auto w-full max-w-5xl">
        <h1
          className="rise beam-text w-fit text-5xl font-bold lg:text-[6rem] lg:leading-[6.5rem]"
          style={{ "--rise-from": "16px" } as CSSProperties}
        >
          Debayan
          <br />
          Biswas
        </h1>
        <p
          className="rise mt-4 max-w-md text-base text-foreground/85 sm:text-xl"
          style={{ "--rise-delay": "100ms" } as CSSProperties}
        >
          Backend engineer specialized in AI systems and integrations.
        </p>
        <div className="rise mt-8 flex flex-wrap gap-4" style={{ "--rise-delay": "180ms" } as CSSProperties}>
          <Link href="/#projects" className="btn-primary">
            View projects
          </Link>
          <Link href="/#contact" className="btn-secondary">
            Contact
          </Link>
        </div>
        <dl
          className="rise mt-12 flex gap-6 sm:gap-12"
          style={{ "--rise-delay": "240ms" } as CSSProperties}
        >
          {RESULTS.map((r) => (
            <div key={r.label} className="flex flex-col-reverse justify-end">
              <dt className="mt-1 text-xs text-foreground/75 sm:text-sm">{r.label}</dt>
              <dd className="whitespace-nowrap text-base font-semibold sm:text-xl">{r.value}</dd>
            </div>
          ))}
        </dl>
      </motion.div>
    </section>
  );
}
