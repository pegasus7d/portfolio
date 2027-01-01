import { ImageResponse } from "next/og";
import { FACTS } from "@/lib/facts";
import { quietColour, wordsColour } from "@/lib/site";

export const alt = "Debayan Biswas, backend engineer specialized in AI systems and integrations";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const RESULTS = [
  [`${FACTS.lookupBefore} to ${FACTS.lookupAfter} ms`, "p99 lookup latency"],
  [String(FACTS.customers), "enterprise customers"],
  [String(FACTS.tests), `LLM tests, ${FACTS.providers} providers`],
];

/** The picture shown when a link to the site is shared. */
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        color: wordsColour,
        backgroundColor: "#000",
        backgroundImage:
          "radial-gradient(circle at 15% 20%, rgba(10,132,255,0.45), transparent 45%), radial-gradient(circle at 90% 85%, rgba(191,90,242,0.3), transparent 45%)",
      }}
    >
      <div style={{ fontSize: 104, letterSpacing: -4 }}>Debayan Biswas</div>
      <div style={{ marginTop: 16, fontSize: 36, color: "rgba(235,235,245,0.75)" }}>
        Backend engineer specialized in AI systems and integrations.
      </div>
      <div style={{ display: "flex", marginTop: 72, gap: 72 }}>
        {RESULTS.map(([value, label]) => (
          <div key={label} style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 44 }}>{value}</div>
            <div style={{ marginTop: 8, fontSize: 26, color: quietColour }}>{label}</div>
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}
