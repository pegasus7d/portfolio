/// <reference types="react/canary" />
import { ViewTransition } from "react";
import type { ReactNode } from "react";

/** Fades between routes; shared titles morph on top of it. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div className="whole">{children}</div>
    </ViewTransition>
  );
}
