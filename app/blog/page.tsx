import type { Metadata } from "next";
import PostCard from "@/components/play/PostCard";
import { getAllPosts } from "@/lib/content";
import { shared } from "@/lib/site";

export const metadata: Metadata = shared({ title: "Blog", description: "Writing about backend systems, LLMs, infrastructure, and engineering.", path: "/blog", type: "website" });

export default function BlogIndex() {
  const posts = getAllPosts();

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl px-4 pb-20 pt-16 sm:px-6 sm:pb-24 md:pb-32">
      <h1 className="text-4xl font-bold sm:text-5xl">Blog</h1>
      <p className="mt-2 text-base text-muted">
        Two short reads, each with something to try.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {posts.length === 0 && (
          <p className="text-muted">No posts yet.</p>
        )}
        {posts.map((post) => <PostCard key={post.slug} post={post} />)}
      </div>
    </div>
  );
}
