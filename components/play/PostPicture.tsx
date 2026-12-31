import "./play.css";

/** A small moving picture of what the post lets you try */
export default function PostPicture({ slug }: { slug: string }) {
  if (slug === "building-intentflow")
    return (
      <svg className="pp" viewBox="0 0 400 176" aria-hidden="true">
        <path d="M32 60C90 8 118 120 168 62S236 20 214 84 296 128 300 62 350 30 368 58" className="pp-loop" />
        <path d="M32 132H368" className="pp-plan" />
        {[32, 144, 256, 368].map((x) => <circle key={x} cx={x} cy="132" r="7" />)}
      </svg>
    );
  return (
    <svg className="pp" viewBox="0 0 400 176" aria-hidden="true">
      {Array.from({ length: 55 }, (_, i) => {
        const row = Math.floor(i / 11), col = i % 11;
        return <rect key={i} x={30 + col * 31.5} y={20 + row * 28} width="25" height="20" rx="6" fill={`hsl(${col * 33} 62% 62%)`} className="pp-file" style={{ "--row": row, animationDelay: `${col * 40}ms` } as React.CSSProperties} />;
      })}
    </svg>
  );
}
