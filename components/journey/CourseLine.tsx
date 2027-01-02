import type { Ref } from "react";
import { CHAPTERS } from "@/lib/journey";
import { SWING, courseAt } from "./rudder";
import "./guide.css";

const LEGS = CHAPTERS.length - 1;
/** The course as a drawing 100 wide for each leg. It bends at every chapter, as a course on a sea chart does at every light. */
const COURSE = Array.from({ length: LEGS * 12 + 1 }, (_, i) => {
  const at = i / 12;
  return `${i ? "L" : "M"}${Math.round(at * 1000) / 10} ${(courseAt(at).low + SWING + 1).toFixed(2)}`;
}).join("");
/** Where the boat is when the opening shows a result: its three pairs of leading lights are three small marks on the first leg */
const PAIRS = [0.24, 0.48, 0.72];

const Way = ({ sailed }: { sailed?: boolean }) => (
  <span className="gu-way" data-sailed={sailed || undefined} aria-hidden="true">
    <svg viewBox={`0 0 ${LEGS * 100} ${SWING * 2 + 2}`} preserveAspectRatio="none">
      <path d={COURSE} />
    </svg>
    {PAIRS.map((at) => (
      <i key={at} className="gu-pair" style={{ "--i": at, "--low": `${courseAt(at).low}px` }} />
    ))}
  </span>
);

interface CourseLineProps {
  ref: Ref<HTMLDivElement>;
  /** The chapter the reader is in */
  at: number;
}
/** The whole page as one course: a light for each chapter, and the boat where the reader is. It can be dragged, see rudder.ts. */
export default function CourseLine({ ref, at }: CourseLineProps) {
  return (
    <div
      ref={ref}
      className="gu-line"
      role="slider"
      tabIndex={0}
      aria-label="Your place on this page"
      aria-valuemin={0}
      aria-valuemax={LEGS}
      aria-valuenow={at}
      aria-valuetext={CHAPTERS.at(at)?.question}
    >
      <Way />
      <Way sailed />
      {CHAPTERS.map((c, i) => (
        <i
          key={c.id}
          className="gu-stop"
          data-past={i <= at || undefined}
          style={{ "--i": i, "--low": `${courseAt(i).low}px` }}
        />
      ))}
      <span className="gu-boat" aria-hidden="true">
        <svg width="32" height="24" viewBox="0 0 32 24">
          {/* by hand: the paint of a small boat */}
          <path d="M4 14h24l-4 7H8z" fill="#c9503f" />
          {/* by hand: the paint of a small boat */}
          <path d="M9 7h8v7H9z" fill="#f4ecdb" />
          <path d="M11 9h4v3h-4z" fill="var(--gold)" />
          {/* by hand: the paint of a small boat */}
          <path d="M20 3v11M20 4l6 8h-6z" stroke="#f4ecdb" strokeWidth="1.4" fill="#f4ecdb" strokeLinejoin="round" />
        </svg>
      </span>
    </div>
  );
}
