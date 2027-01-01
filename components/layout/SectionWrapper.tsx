"use client";

import type { ReactNode } from "react";
import { useEntrance } from "@/hooks/useEntrance";

interface SectionWrapperProps {
  id: string;
  children: ReactNode;
  className?: string;
}

export default function SectionWrapper({ id, children, className = "" }: SectionWrapperProps) {
  const ref = useEntrance<HTMLElement>();

  return (
    <section ref={ref} id={id} className={`page section ${className}`.trim()}>
      {children}
    </section>
  );
}
