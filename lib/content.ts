import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkHtml from "remark-html";
import { POST, PROJECT, agreed } from "./contract";
import type { Written } from "./contract";
import type { ProjectMeta, Project, PostMeta, Post } from "./types";

const CONTENT_DIR = path.join(process.cwd(), "content");
const PROJECTS_DIR = path.join(CONTENT_DIR, "projects");
const BLOG_DIR = path.join(CONTENT_DIR, "blog");

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function readDir(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
}

async function markdownToHtml(md: string): Promise<string> {
  const result = await remark().use(remarkGfm).use(remarkHtml).process(md);
  return result.toString();
}

/** Every file in one folder of content/, checked, with its name in the address */
function readAll<T extends { slug: string }>(dir: string, contract: Parameters<typeof agreed<Written<T>>>[2]) {
  return readDir(dir).map((file) => {
    const filePath = path.join(dir, file);
    const { data, content } = matter(fs.readFileSync(filePath, "utf-8"));
    const meta = agreed(path.relative(process.cwd(), filePath), data, contract);
    return { meta: { ...meta, slug: meta.slug ?? file.replace(/\.md$/, "") }, content };
  });
}

/** One file by its address, with its text as HTML */
async function readOne<T extends { slug: string }>(
  dir: string,
  contract: Parameters<typeof agreed<Written<T>>>[2],
  slug: string,
) {
  const found = readAll<T>(dir, contract).find(({ meta }) => meta.slug === slug);
  return found ? { ...found.meta, html: await markdownToHtml(found.content) } : null;
}

const newestFirst = (a: { date: string }, b: { date: string }) =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

/** Every project, the newest first */
export const getAllProjects = (): ProjectMeta[] =>
  readAll<ProjectMeta>(PROJECTS_DIR, PROJECT)
    .map(({ meta }) => meta)
    .sort(newestFirst);

/** One project with its text as HTML, or null */
export const getProjectBySlug = (slug: string): Promise<Project | null> =>
  readOne<ProjectMeta>(PROJECTS_DIR, PROJECT, slug);

/** The address of every project */
export const getProjectSlugs = () => getAllProjects().map((p) => p.slug);

// ---------------------------------------------------------------------------
// Blog
// ---------------------------------------------------------------------------

/** Every post that is not a draft, the newest first */
export const getAllPosts = (): PostMeta[] =>
  readAll<PostMeta>(BLOG_DIR, POST)
    .map(({ meta }) => meta)
    .filter((p) => !p.draft)
    .sort(newestFirst);

/** One post with its text as HTML, or null */
export const getPostBySlug = (slug: string): Promise<Post | null> => readOne<PostMeta>(BLOG_DIR, POST, slug);

/** The address of every post that is not a draft */
export const getPostSlugs = () => getAllPosts().map((p) => p.slug);
