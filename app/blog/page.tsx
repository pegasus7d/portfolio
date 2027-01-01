import type { Metadata } from "next";
import PostCard from "@/components/play/PostCard";
import { getAllPosts } from "@/lib/content";
import { shared } from "@/lib/site";
import "./blog.css";

export const metadata: Metadata = shared({
  title: "Blog",
  description: "Writing about backend systems, LLMs, infrastructure, and engineering.",
  path: "/blog",
  type: "website",
});

export default function BlogIndex() {
  const posts = getAllPosts();

  return (
    <div className="page page-room blog">
      <h1 className="page-title">Blog</h1>
      <p>Two short reads, each with something to try.</p>

      <div className="blog-posts">
        {posts.length === 0 && <p>No posts yet.</p>}
        {posts.map((post) => (
          <PostCard key={post.slug} post={post} />
        ))}
      </div>
    </div>
  );
}
