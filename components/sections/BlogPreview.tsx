import Link from "next/link";
import PostCard from "@/components/play/PostCard";
import { SectionWrapper } from "@/components/layout";
import { SectionContinue } from "@/components/journey";
import type { PostMeta } from "@/lib/types";

interface BlogPreviewProps {
  posts: PostMeta[];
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
          <PostCard key={post.slug} post={post} />
        ))}
      </div>

      <SectionContinue cta="Get in touch" toId="contact" />
    </SectionWrapper>
  );
}
