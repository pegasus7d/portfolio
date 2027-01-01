import "./lantern.css";

/** A brass lantern, like those on the ships. Lit means: at work. */
export default function Lantern({ lit }: { lit: boolean }) {
  return (
    <svg className="lantern" data-lit={lit || undefined} viewBox="0 0 60 84" aria-hidden="true">
      <circle className="lantern-glow" cx="30" cy="48" r="30" />
      <path className="lantern-wire" d="M18 20a12 14 0 0 1 24 0" />
      <path className="lantern-brass" d="M20 20h20l4 9H16zM14 68h32v8H14z" />
      <path className="lantern-glass" d="M17 30h26q6 18 0 38H17q-6-20 0-38z" />
      <path className="lantern-flame" d="M30 38q9 12 6 20a6 6 0 0 1-12 0q-3-8 6-20z" />
      <path className="lantern-wire" d="M22 31q-5 18 0 37M38 31q5 18 0 37" />
    </svg>
  );
}
