import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { shortDate } from "@/lib/date";
import PageBar from "@/components/layout/PageBar";
import Ideas from "@/components/play/Ideas";
import PostDemo from "@/components/demos/Posts";
import { getAllPosts, getPostBySlug, getPostSlugs } from "@/lib/content";
import { shared } from "@/lib/site";
import "@/components/ui/full-story.css";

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

  return shared({ title: post.title, description: post.summary, path: `/blog/${slug}`, type: "article" });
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
      <div className="sticky top-20 z-bar mx-auto h-14 w-full max-w-3xl px-4 sm:px-6">
        <PageBar
          back={{ href: "/blog", title: "Blog" }}
          title={post.title}
          next={next && { href: `/blog/${next.slug}`, title: next.title }}
        />
      </div>
      <article className="mx-auto mt-10 w-full min-w-0 max-w-3xl px-4 sm:px-6">
        <header className="mt-6">
          <time className="text-xs text-muted">{shortDate(post.date)}</time>
          <h1 className="mt-2 text-balance text-4xl font-bold sm:text-5xl">{post.title}</h1>
          <div className="mt-4 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-surface px-2 py-1 text-xs text-muted">
                {tag}
              </span>
            ))}
          </div>
        </header>

        <div className="mt-10">
          <PostDemo slug={slug} />
        </div>

        {post.ideas && <Ideas ideas={post.ideas} />}
        <details className="full-story mt-6">
          <summary>Read the technical version</summary>
          <div className="prose-custom mt-4" dangerouslySetInnerHTML={{ __html: post.html }} />
        </details>
      </article>
    </div>
  );
}
