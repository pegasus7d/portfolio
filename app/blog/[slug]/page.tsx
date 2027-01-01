import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { shortDate } from "@/lib/date";
import Fold from "@/components/ui/Fold";
import PageBar from "@/components/layout/PageBar";
import Ideas from "@/components/play/Ideas";
import PostDemo from "@/components/demos/Posts";
import { getAllPosts, getPostBySlug, getPostSlugs } from "@/lib/content";
import { shared } from "@/lib/site";
import "@/app/blog/blog.css";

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
    <div className="page-room">
      <div className="page post-bar">
        <PageBar
          back={{ href: "/blog", title: "Blog" }}
          title={post.title}
          next={next && { href: `/blog/${next.slug}`, title: next.title }}
        />
      </div>
      <article className="page post">
        <header>
          <time>{shortDate(post.date)}</time>
          <h1 className="page-title">{post.title}</h1>
          <div className="tags">
            {post.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        </header>

        <div className="post-demo">
          <PostDemo slug={slug} />
        </div>

        {post.ideas && <Ideas ideas={post.ideas} />}
        <Fold look="words" title="Read the technical version" className="post-long">
          <div className="prose-custom" dangerouslySetInnerHTML={{ __html: post.html }} />
        </Fold>
      </article>
    </div>
  );
}
