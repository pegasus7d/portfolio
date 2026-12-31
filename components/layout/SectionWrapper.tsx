"use client";

import { type ReactNode } from "react";
import { useScrollTrigger, type ScrollTriggerOptions } from "@/hooks/useScrollTrigger";

interface SectionWrapperProps {
  id: string;
  children: ReactNode;
  className?: string;
  animation?: ScrollTriggerOptions;
}

export default function SectionWrapper({
  id,
  children,
  className = "",
  animation,
}: SectionWrapperProps) {
  const ref = useScrollTrigger<HTMLElement>(animation);

  return (
    <section
      ref={ref}
      id={id}
      className={`mx-auto w-full min-w-0 max-w-5xl px-4 sm:px-6 py-14 sm:py-16 md:py-20 ${className}`}
    >
      {children}
    </section>
  );
}
