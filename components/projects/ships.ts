/** The picture at the top of each project page: the deck of that project's ship, made by scripts/render.mjs. */
interface Ship {
  /** What the picture shows, for someone who cannot see it */
  seen: string;
  /** In sizes: wide for computers, upright for phones, and one for browsers without AVIF. In full, so `bun run dead` sees what is used. */
  wide: string;
  tall: string;
  old: string;
  /** The middle of the nearest lamp in the wide picture, in percent from the left and from the top. Its light flickers there. */
  flame: [number, number];
  /** How far down the lamp of the lighthouse is, in percent */
  light: number;
}

export const SHIPS: Partial<Record<string, Ship>> = {
  "usage-insights": {
    seen: "The deck of the Usage Insights ship at night. Ten brass gauges hang on one board under a lantern. The lighthouse shines behind the wheelhouse.",
    wide: "/world/usage-insights-wide-1440.avif 1440w, /world/usage-insights-wide-2880.avif 2880w",
    tall: "/world/usage-insights-tall-390.avif 390w, /world/usage-insights-tall-780.avif 780w",
    old: "/world/usage-insights-wide-1440.webp",
    flame: [92, 46],
    light: 13,
  },
  cimba: {
    seen: "The deck of the AI Workspace ship at night. A brass speaking tube stands beside an open book and a stamp, in the light of a lantern. The lighthouse shines behind the wheelhouse.",
    wide: "/world/cimba-wide-1440.avif 1440w, /world/cimba-wide-2880.avif 2880w",
    tall: "/world/cimba-tall-390.avif 390w, /world/cimba-tall-780.avif 780w",
    old: "/world/cimba-wide-1440.webp",
    flame: [87, 71],
    light: 12,
  },
  integrations: {
    seen: "The deck of the Integrations ship at night. 28 small lamps hang from the mast to every side, and a lantern stands on the cargo. The lighthouse shines behind the wheelhouse.",
    wide: "/world/integrations-wide-1440.avif 1440w, /world/integrations-wide-2880.avif 2880w",
    tall: "/world/integrations-tall-390.avif 390w, /world/integrations-tall-780.avif 780w",
    old: "/world/integrations-wide-1440.webp",
    flame: [86, 64],
    light: 13,
  },
  intentflow: {
    seen: "The deck of the IntentFlow ship at night. The handle that gives orders to the engine points straight up, and a plan with four steps lies beside it. The lighthouse shines behind the wheelhouse.",
    wide: "/world/intentflow-wide-1440.avif 1440w, /world/intentflow-wide-2880.avif 2880w",
    tall: "/world/intentflow-tall-390.avif 390w, /world/intentflow-tall-780.avif 780w",
    old: "/world/intentflow-wide-1440.webp",
    flame: [91, 75],
    light: 9,
  },
  "ask-cimba-tests": {
    seen: "The deck of the Ask Cimba Tests ship at night. A brass balance holds weights on one side and a bag on the other, and it is level. The lighthouse shines behind the wheelhouse.",
    wide: "/world/ask-cimba-tests-wide-1440.avif 1440w, /world/ask-cimba-tests-wide-2880.avif 2880w",
    tall: "/world/ask-cimba-tests-tall-390.avif 390w, /world/ask-cimba-tests-tall-780.avif 780w",
    old: "/world/ask-cimba-tests-wide-1440.webp",
    flame: [91, 72],
    light: 11,
  },
  "distributed-encode": {
    seen: "The deck of the Distributed Encode ship at night. Three of five lanterns on a bench are lit, and before them boxes of one size wait in a line. The lighthouse shines behind the wheelhouse.",
    wide: "/world/distributed-encode-wide-1440.avif 1440w, /world/distributed-encode-wide-2880.avif 2880w",
    tall: "/world/distributed-encode-tall-390.avif 390w, /world/distributed-encode-tall-780.avif 780w",
    old: "/world/distributed-encode-wide-1440.webp",
    flame: [78, 71],
    light: 7,
  },
  "ai-video-studio": {
    seen: "The deck of the AI Video Studio ship at night. A film projector with two reels stands on the cargo, beside seven film cans. The lighthouse shines behind the wheelhouse.",
    wide: "/world/ai-video-studio-wide-1440.avif 1440w, /world/ai-video-studio-wide-2880.avif 2880w",
    tall: "/world/ai-video-studio-tall-390.avif 390w, /world/ai-video-studio-tall-780.avif 780w",
    old: "/world/ai-video-studio-wide-1440.webp",
    flame: [92, 46],
    light: 8,
  },
  "command-center": {
    seen: "The deck of the Command Center ship at night. A brass telescope stands beside a signal lamp with its shutter closed. The lighthouse shines behind the wheelhouse.",
    wide: "/world/command-center-wide-1440.avif 1440w, /world/command-center-wide-2880.avif 2880w",
    tall: "/world/command-center-tall-390.avif 390w, /world/command-center-tall-780.avif 780w",
    old: "/world/command-center-wide-1440.webp",
    flame: [92, 46],
    light: 8,
  },
};
