"use client";

import dynamic from "next/dynamic";
import Safe from "@/components/ui/Safe";

const ProjectScene = dynamic(() => import("./ProjectScene"), { ssr: false });

/** The project's picture, in a box that keeps its height while it loads. */
export default function LazyScene({ slug }: { slug: string }) {
  return (
    <div className="h-60 overflow-hidden rounded-3xl bg-[#0b0b0d]" aria-hidden="true">
      <Safe><ProjectScene slug={slug} /></Safe>
    </div>
  );
}
