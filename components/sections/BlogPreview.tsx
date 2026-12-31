"use client";

import Link from "next/link";
import { useCallback, useRef } from "react";
import { SectionWrapper } from "@/components/layout";
import { SectionContinue } from "@/components/journey";
import type { PostMeta } from "@/lib/types";

interface BlogPreviewProps {
  posts: PostMeta[];
}

function BlogCard({ post }: { post: PostMeta }) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mouse-x", `${((e.clientX - rect.left) / rect.width) * 100}%`);
    el.style.setProperty("--mouse-y", `${((e.clientY - rect.top) / rect.height) * 100}%`);
  }, []);

  return (
    <Link href={`/blog/${post.slug}`} className="pressable block h-full rounded-3xl">
      <div
        ref={ref}
        onMouseMove={onMove}
        className="card-glow card-lift group h-full rounded-3xl p-6"
      >
        <time className="text-xs text-[var(--text-muted)]">
          {new Date(post.date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </time>
        <h3 className="mt-2 text-xl font-semibold group-hover:text-[var(--accent)] transition-colors">
          {post.title}
        </h3>
        <p className="mt-2 text-sm text-[var(--text-muted)] line-clamp-3">
          {post.summary}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {post.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-white/[0.06] px-2 py-1 text-xs text-[var(--text-muted)]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}

export default function BlogPreview({ posts }: BlogPreviewProps) {
  return (
    <SectionWrapper id="blog" staggerChildren>
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h2 className="min-w-0 text-3xl font-bold sm:text-4xl">Blog</h2>
        <Link
          href="/blog"
          className="shrink-0 text-sm text-[var(--accent)] transition-opacity hover:opacity-80"
        >
          View all &rarr;
        </Link>
      </div>

      <div className="mt-10 grid min-w-0 gap-6 md:grid-cols-2">
        {posts.map((post) => (
          <BlogCard key={post.slug} post={post} />
        ))}
      </div>

      <SectionContinue cta="Get in touch" toId="contact" />
    </SectionWrapper>
  );
}
