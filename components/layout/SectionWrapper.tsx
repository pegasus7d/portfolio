"use client";

import { type ReactNode } from "react";
import { useEntrance } from "@/hooks/useEntrance";

interface SectionWrapperProps {
  id: string;
  children: ReactNode;
  className?: string;
}

export default function SectionWrapper({
  id,
  children,
  className = "",
}: SectionWrapperProps) {
  const ref = useEntrance<HTMLElement>();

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
