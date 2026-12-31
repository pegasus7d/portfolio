"use client";

import type { JourneyStepId } from "@/lib/journey";
import { scrollToSectionId } from "@/lib/journey";

interface SectionContinueProps {
  cta: string;
  toId: JourneyStepId;
  className?: string;
}

export default function SectionContinue({
  cta,
  toId,
  className = "",
}: SectionContinueProps) {
  return (
    <div
      className={[
        "mt-14 flex justify-center border-t border-white/[0.06] px-2 pt-10 md:mt-16 md:pt-12",
        className,
      ].join(" ")}
    >
      <button
        type="button"
        onClick={() => scrollToSectionId(toId, "smooth")}
        className="pressable group flex flex-col items-center gap-2 text-center text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
      >
        <span className="max-w-[min(100%,22rem)] text-balance font-semibold tracking-wide text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent)]">
          {cta}
        </span>
        <span
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.08] text-[var(--accent)] transition-transform duration-fast group-hover:translate-y-1"
          aria-hidden
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M12 5v14M5 12l7 7 7-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
    </div>
  );
}
