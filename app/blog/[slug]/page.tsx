import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PageBar from "@/components/layout/PageBar";
import PostDemo from "@/components/demos/Posts";
import { getAllPosts, getPostBySlug, getPostSlugs } from "@/lib/content";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Post Not Found" };

  return {
    title: post.title,
    description: post.summary,
  };
}

export default async function BlogPost({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  const all = getAllPosts();
  const at = all.findIndex((p) => p.slug === slug);
  const next = all.length > 1 ? all[(at + 1) % all.length] : undefined;

  return (
    <div className="pb-20 pt-6 sm:pb-24 md:pb-32">
    <div className="sticky top-20 z-30 mx-auto h-14 w-full max-w-3xl px-4 sm:px-6">
      <PageBar back={{ href: "/blog", title: "Blog" }} title={post.title} next={next && { href: `/blog/${next.slug}`, title: next.title }} />
    </div>
    <article className="mx-auto mt-10 w-full min-w-0 max-w-3xl px-4 sm:px-6">

      <header className="mt-6">
        <time className="text-xs text-[var(--text-muted)]">
          {new Date(post.date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </time>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
          {post.title}
        </h1>
        <div className="mt-4 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[var(--surface)] px-2 py-1 text-xs text-[var(--text-muted)]"
            >
              {tag}
            </span>
          ))}
        </div>
      </header>

      <div className="mt-10">
        <PostDemo slug={slug} />
      </div>

      <div
        className="prose-custom mt-10"
        dangerouslySetInnerHTML={{ __html: post.html }}
      />
    </article>
    </div>
  );
}
