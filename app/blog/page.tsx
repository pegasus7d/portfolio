import type { Metadata } from "next";
import Desk from "@/components/blog/Desk";
import PostCard from "@/components/play/PostCard";
import { getAllPosts } from "@/lib/content";
import { shared } from "@/lib/site";
import "@/components/ui/scene.css";
import "@/components/blog/keeper.css";
import "./blog.css";

export const metadata: Metadata = shared({
  title: "Blog",
  description: "How I cut 55 AI test files to 11, and why IntentFlow plans before it runs.",
  path: "/blog",
  type: "website",
});

export default function BlogIndex() {
  const posts = getAllPosts();

  return (
    <div className="blog">
      <Desk />
      <div className="page page-room">
        <div className="sn-words kr-words">
          <h1 className="page-title">Blog</h1>
          <p>Two short reads, each with something to try.</p>
        </div>

        <div className="blog-posts">
          {posts.length === 0 && <p>No posts yet.</p>}
          {posts.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      </div>
    </div>
  );
}
