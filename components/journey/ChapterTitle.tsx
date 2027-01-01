import { CHAPTERS } from "@/lib/journey";
import "@/components/world/world.css";
import "@/components/world/scene.css";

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
    <header className="on-sea">
      <p className="text-sm font-semibold text-gold">{chapter.hour}</p>
      <h2 className="mt-1 text-balance text-3xl font-bold sm:text-4xl">{chapter.question}</h2>
      {children && <p className="mt-2 max-w-2xl text-balance text-base text-muted">{children}</p>}
    </header>
  );
}
