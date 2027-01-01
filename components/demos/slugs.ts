/** Projects with a demo to play. Kept apart so the home page can ask without loading the demos. */
const PLAYABLE = [
  "cimba",
  "integrations",
  "ask-cimba-tests",
  "usage-insights",
  "intentflow",
  "command-center",
  "distributed-encode",
  "ai-video-studio",
];
export const hasDemo = (slug: string) => PLAYABLE.includes(slug);
