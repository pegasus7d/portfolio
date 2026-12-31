import Link from "next/link";
import PostPicture from "@/components/play/PostPicture";
import type { Metadata } from "next";
import { getAllPosts } from "@/lib/content";

export const metadata: Metadata = {
  title: "Blog",
  description: "Writing about backend systems, LLMs, infrastructure, and engineering.",
};

export default function BlogIndex() {
  const posts = getAllPosts();

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl px-4 pb-20 pt-16 sm:px-6 sm:pb-24 md:pb-32">
      <h1 className="text-3xl font-bold sm:text-4xl">Blog</h1>
      <p className="mt-2 text-base text-[var(--text-muted)]">
        Two short reads, each with something to try.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {posts.length === 0 && (
          <p className="text-[var(--text-muted)]">No posts yet.</p>
        )}
        {posts.map((post) => (
          <article
            key={post.slug}
            className="card-glow pressable group overflow-hidden rounded-3xl"
          >
            <Link href={`/blog/${post.slug}`} className="flex h-full flex-col">
              <PostPicture slug={post.slug} />
              <div className="flex flex-1 flex-col p-6">
              <time className="text-xs text-[var(--text-muted)]">
                {new Date(post.date).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
              <h2 className="mt-1 text-xl font-semibold group-hover:text-[var(--accent)] transition-colors">
                {post.title}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                {post.summary}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--bg)] px-2 py-1 text-xs text-[var(--text-muted)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <span className="mt-auto pt-6 text-sm text-blue-400">Read and try it <span aria-hidden="true" className="card-arrow inline-block">&rarr;</span></span>
              </div>
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
