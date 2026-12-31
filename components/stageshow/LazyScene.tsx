"use client";

import dynamic from "next/dynamic";

const ProjectScene = dynamic(() => import("./ProjectScene"), { ssr: false });

/** The project's picture, in a box that keeps its height while it loads. */
export default function LazyScene({ slug }: { slug: string }) {
  return (
    <div className="h-60 overflow-hidden rounded-card bg-[#0b0b0d]" aria-hidden="true">
      <ProjectScene slug={slug} />
    </div>
  );
}
