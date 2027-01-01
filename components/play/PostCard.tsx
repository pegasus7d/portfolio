"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import Safe from "@/components/ui/Safe";
import { useInView } from "@/hooks/useInView";
import type { PostMeta } from "@/lib/types";

const PostScene = dynamic(() => import("@/components/stageshow/PostScene"), { ssr: false });

/** A post, with a short film of its idea on top. The film can be paused. */
export default function PostCard({ post }: { post: PostMeta }) {
  const { ref: box, inView: near } = useInView<HTMLDivElement>({ rootMargin: "400px 0px" });
  const [paused, setPaused] = useState(false);
  return (
    <div ref={box} className="relative h-full">
      <Link
        href={`/blog/${post.slug}`}
        className="card-glow card-lift pressable group flex h-full flex-col overflow-hidden rounded-card"
      >
        <div className="h-[288px] shrink-0 overflow-hidden bg-panel" aria-hidden="true">
          {near && (
            <Safe key={String(paused)}>
              <PostScene slug={post.slug} still={paused} />
            </Safe>
          )}
        </div>
        <div className="flex flex-1 flex-col p-6">
          <h3 className="text-balance text-xl font-semibold">{post.title}</h3>
          <p className="mt-2 text-base text-primary/80">{post.summary}</p>
          <span className="mt-auto pt-6 text-sm text-link">
            {"Read and try it "}
            <span aria-hidden="true" className="card-arrow inline-block">
              &rarr;
            </span>
          </span>
        </div>
      </Link>
      <button
        type="button"
        className="film-pause"
        aria-label={`${paused ? "Play" : "Pause"} the film for ${post.title}`}
        onClick={() => setPaused(!paused)}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          {paused ? <path d="M4 2.5v11l9.5-5.5z" /> : <path d="M4 3h3v10H4zM9 3h3v10H9z" />}
        </svg>
      </button>
    </div>
  );
}
