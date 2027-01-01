import { CHAPTERS } from "@/lib/journey";
import "@/components/world/world.css";
import "@/components/world/scene.css";
import "./chapter-title.css";

/** A chapter's hour and the question it answers */
export default function ChapterTitle({
  id,
  children,
}: {
  id: (typeof CHAPTERS)[number]["id"];
  children?: React.ReactNode;
}) {
  const chapter = CHAPTERS.find((c) => c.id === id);
  if (!chapter) return null;
  return (
    <header className="on-sea chapter-title">
      <p className="chapter-hour">{chapter.hour}</p>
      <h2>{chapter.question}</h2>
      {children && <p className="chapter-words">{children}</p>}
    </header>
  );
}
