import Still from "@/components/ui/Still";
import { shortDate } from "@/lib/date";
import type { PostMeta } from "@/lib/types";
import "./keeper.css";

/** A word like "Re-architecting" stays in one piece. The browser would break it at its hyphen, and a phone shows half a word. */
const whole = (title: string) =>
  title.split(/(\S+-\S+)/).map((part, i) =>
    i % 2 ? (
      <span key={part} className="kr-whole">
        {part}
      </span>
    ) : (
      part
    ),
  );

/** The beginning of a post, as an entry on an empty page of the logbook: date, title, and what it is about. Nothing moves behind it. */
export default function Entry({ post }: { post: PostMeta }) {
  return (
    <header className="kr-entry">
      <div className="kr-paper">
        <Still
          wide="/world/page-wide-1440.avif 1440w, /world/page-wide-2880.avif 2880w"
          tall="/world/page-tall-390.avif 390w, /world/page-tall-780.avif 780w"
          old="/world/page-wide-1440.webp"
          seen=""
          width={1440}
          height={600}
        />
      </div>
      <time>{shortDate(post.date)}</time>
      <h1 className="page-title">{whole(post.title)}</h1>
      <div className="kr-tags">
        {post.tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
    </header>
  );
}
