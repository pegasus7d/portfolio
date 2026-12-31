"use client";

import { useRef, useLayoutEffect, useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { Mail } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import LiquidGlass from "@/components/ui/LiquidGlass";
import { SectionWrapper } from "@/components/layout";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { ComponentType, SVGProps } from "react";

const ParticleBgLight = dynamic(
  () => import("@/components/particles/ParticleBgLight"),
  { ssr: false }
);

interface ContactLink {
  label: string;
  href: string;
  display: string;
  icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;
}

const LINKS: ContactLink[] = [
  {
    label: "Email",
    href: "mailto:debayan.iitkgp@gmail.com",
    display: "debayan.iitkgp@gmail.com",
    icon: Mail,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/debayan-biswas",
    display: "linkedin.com/in/debayan-biswas",
    icon: LinkedinIcon,
  },
  {
    label: "GitHub",
    href: "https://github.com/pegasus7d",
    display: "github.com/pegasus7d",
    icon: GithubIcon,
  },
];

export default function Contact() {
  const sectionInnerRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const blobARef = useRef<HTMLDivElement>(null);
  const blobBRef = useRef<HTMLDivElement>(null);
  const [spotlightVisible, setSpotlightVisible] = useState(false);
  const reduced = useReducedMotion();

  const onMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (reduced || !spotlightRef.current || !sectionInnerRef.current) return;
      const rect = sectionInnerRef.current.getBoundingClientRect();
      spotlightRef.current.style.left = `${e.clientX - rect.left}px`;
      spotlightRef.current.style.top = `${e.clientY - rect.top}px`;
      if (!spotlightVisible) setSpotlightVisible(true);
    },
    [reduced, spotlightVisible]
  );

  const onMouseLeave = useCallback(() => {
    setSpotlightVisible(false);
  }, []);

  useLayoutEffect(() => {
    if (reduced || !sectionInnerRef.current) return;

    const loops: gsap.core.Tween[] = [];

    // Primary: gentle vertical breath centered on heading
    if (blobARef.current) {
      loops.push(gsap.to(blobARef.current, {
        y: -8,
        scale: 1.03,
        duration: 8,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
      }));
    }
    // Secondary: slow horizontal drift
    if (blobBRef.current) {
      loops.push(gsap.to(blobBRef.current, {
        x: 15,
        duration: 14,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        delay: 2,
      }));
    }

    return () => loops.forEach((loop) => loop.kill());
  }, [reduced]);

  return (
    <SectionWrapper id="contact" className="overflow-x-hidden">
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div
        ref={sectionInnerRef}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
        className="relative isolate overflow-hidden py-16 text-center"
      >
        {/* Decorative layer: clip blur orbs + particles to section width */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden [mask-image:linear-gradient(transparent,black_30%,black_70%,transparent)]"
          aria-hidden
        >
          <ParticleBgLight />

          {/* Primary light — centered on heading, moderate intensity */}
          <div
            ref={blobARef}
            className="pointer-events-none absolute left-1/2 w-[min(120%,56rem)] max-w-[100vw] -translate-x-1/2 will-change-transform"
            aria-hidden="true"
            style={{
              height: 400,
              top: "8%",
              filter: "blur(40px)",
              background:
                "radial-gradient(ellipse at center, rgba(59,130,246,0.45) 0%, rgba(59,130,246,0.14) 40%, transparent 70%)",
            }}
          />
          {/* Secondary fill — kept within horizontal bounds */}
          <div
            ref={blobBRef}
            className="pointer-events-none absolute left-0 w-[min(130%,28rem)] max-w-[100vw] will-change-transform"
            aria-hidden="true"
            style={{
              height: 500,
              top: "-5%",
              filter: "blur(50px)",
              background:
                "radial-gradient(ellipse at center, rgba(167,139,250,0.32) 0%, rgba(167,139,250,0.1) 35%, transparent 65%)",
            }}
          />
          {/* Tertiary fill — right side, width capped */}
          <div
            className="pointer-events-none absolute bottom-[-15%] right-0 w-[min(130%,32rem)] max-w-[100vw]"
            aria-hidden="true"
            style={{
              height: 450,
              filter: "blur(50px)",
              background:
                "radial-gradient(ellipse at center, rgba(59,130,246,0.04) 0%, transparent 55%)",
            }}
          />
        </div>

        {/* Cursor-follow spotlight (outside clip layer so it tracks over content) */}
        <div
          ref={spotlightRef}
          className="pointer-events-none absolute hidden md:block"
          aria-hidden="true"
          style={{
            width: 400,
            height: 400,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(59,130,246,0.07) 0%, transparent 70%)",
            transform: "translate(-50%, -50%)",
            opacity: spotlightVisible ? 1 : 0,
            transition: "opacity 0.4s",
            zIndex: 1,
          }}
        />

        <div className="relative isolate z-10 mx-auto max-w-2xl px-4 py-10 sm:px-10 sm:py-12">
          <LiquidGlass radius={32} bezel={28} strength={64} />
        <h2
         
          className="relative z-10 inline-block text-3xl font-bold sm:text-4xl text-gradient"
        >
          Get in touch
        </h2>

        <p
         
          className="relative z-10 mt-4 text-foreground/75"
        >
          Open to backend roles — AI systems, APIs and integrations. Let&apos;s talk.
        </p>

        {/* Divider */}
        <div
         
          className="relative z-10 mx-auto mt-8 h-px w-56 origin-center opacity-60"
          style={{
            background: "linear-gradient(90deg, transparent 5%, rgba(59,130,246,0.25) 35%, rgba(167,139,250,0.18) 65%, transparent 95%)",
          }}
        />

        {/* Contact links */}
        <div className="relative z-10 mt-8 flex flex-col items-center gap-2">
          {LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <a
                key={link.label}
                href={link.href}
               
                target={link.href.startsWith("mailto") ? undefined : "_blank"}
                rel={link.href.startsWith("mailto") ? undefined : "noopener noreferrer"}
                className="contact-link pressable group relative flex w-full max-w-md items-center gap-4 rounded-2xl px-2 py-2 text-sm sm:px-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.08]">
                  <Icon
                    size={16}
                    className="text-foreground/80"
                  />
                </span>

                <div className="min-w-0 flex flex-col items-start gap-1 text-left sm:flex-row sm:items-center sm:gap-4">
                  <span className="shrink-0 font-medium text-[var(--text-primary)]">
                    {link.label}
                  </span>
                  <span className="relative break-all text-sm text-foreground/70 sm:break-normal">
                    {link.display}
                  </span>
                </div>

                <span className="card-arrow ml-auto hidden text-foreground/60 sm:block" aria-hidden="true">
                  &rarr;
                </span>
              </a>
            );
          })}
        </div>
        </div>
      </div>
    </SectionWrapper>
  );
}
