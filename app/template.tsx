/// <reference types="react/canary" />
import { ViewTransition, type ReactNode } from "react";

/** Fades between routes; shared titles morph on top of it. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div className="min-w-0 max-w-full overflow-x-hidden">{children}</div>
    </ViewTransition>
  );
}
