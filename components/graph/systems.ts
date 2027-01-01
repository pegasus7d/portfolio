import { FACTS } from "@/lib/facts";
import type { Filled } from "@/lib/list";

/** Glyphs for stops that are not a product with a logo */
export type Glyph = "ask" | "shield" | "film" | "pieces" | "yes" | "judge" | "report" | "done";

interface Stop {
  name: string;
  glyph?: Glyph;
  logos?: [file: string, label: string][];
  note: string;
}
/** One moment: where the light is, what to say, and how it went */
export interface Beat {
  at: number;
  say: string;
  mood?: "good" | "bad";
  waiting?: number;
  workers?: number;
}
export interface System {
  slug: string;
  name: string;
  send: string;
  stops: Stop[];
  run: Beat[];
  twist: { ask: string; run: Beat[] };
}

/** Four systems from my projects. Every step here is described on the project's own page. */
export const SYSTEMS: Filled<System> = [
  {
    slug: "integrations",
    name: "Answer a question",
    send: "Ask the question",
    stops: [
      { name: "Question", glyph: "ask", note: "Plain English" },
      { name: "Cimba", logos: [["java-2", "Java"]], note: "Java, AI" },
      { name: "Permission", glyph: "shield", note: "Set by an admin" },
      {
        name: "Your apps",
        logos: [
          ["apps/shopify-2", "Shopify"],
          ["apps/googleads-2", "Google Ads"],
        ],
        note: "OAuth 2.0 sign-in",
      },
      { name: "Answer", glyph: "done", note: "One reply" },
    ],
    run: [
      { at: 0, say: "Someone asks which ad brought in the most sales." },
      { at: 1, say: "The AI works out which apps it needs to look at." },
      { at: 2, say: "Is it allowed to? The admin said yes." },
      { at: 3, say: "It signs in safely, then reads the shop and the ads." },
      { at: 4, say: "One answer, from two apps, with no spreadsheet.", mood: "good" },
    ],
    twist: {
      ask: "What if the admin says no?",
      run: [
        { at: 0, say: "The same question comes in." },
        { at: 1, say: "The AI works out which apps it needs." },
        { at: 2, say: "The admin has blocked this app.", mood: "bad" },
        { at: 2, say: "So it stops here and says so. No data was read.", mood: "good" },
      ],
    },
  },
  {
    slug: "distributed-encode",
    name: "Encode a video",
    send: "Send one video",
    stops: [
      { name: "Video", glyph: "film", note: "Arrives" },
      { name: "Pieces", glyph: "pieces", note: "Shared storage" },
      { name: "Queue", logos: [["redis", "Redis"]], note: "Redis, BullMQ" },
      {
        name: "Workers",
        logos: [
          ["kubernetes-2", "Kubernetes"],
          ["ffmpeg", "FFmpeg"],
        ],
        note: "Kubernetes, KEDA",
      },
      { name: "Ready", glyph: "done", note: "To watch" },
    ],
    run: [
      { at: 0, say: "A long video arrives.", workers: 1 },
      { at: 1, say: "It is handled in pieces, so no single machine is stuck with it.", workers: 1 },
      { at: 2, say: "The pieces wait in line.", waiting: 3, workers: 1 },
      { at: 3, say: "The line is short, so one worker is enough.", waiting: 1, workers: 1 },
      { at: 4, say: "Done, and nothing was switched on for no reason.", mood: "good", workers: 1 },
    ],
    twist: {
      ask: "What if 20 arrive at once?",
      run: [
        { at: 0, say: "Twenty videos arrive together.", workers: 1 },
        { at: 2, say: "The line gets long.", mood: "bad", waiting: 20, workers: 1 },
        { at: 3, say: "The system sees the line and switches on more workers, up to five.", waiting: 14, workers: 5 },
        { at: 4, say: "The line empties.", waiting: 0, workers: 5 },
        {
          at: 3,
          say: `Then the extra workers switch off. Idle time fell by ${FACTS.idleLess}%.`,
          mood: "good",
          waiting: 0,
          workers: 1,
        },
      ],
    },
  },
  {
    slug: "intentflow",
    name: "Run a request",
    send: "Send the request",
    stops: [
      { name: "Request", glyph: "ask", note: "One sentence" },
      {
        name: "Planner",
        logos: [
          ["chatgpt-2", "OpenAI"],
          ["googlegemini", "Gemini"],
        ],
        note: "AI, used once",
      },
      { name: "Your yes", glyph: "yes", note: "Always asked" },
      {
        name: "Local run",
        logos: [
          ["go-2", "Go"],
          ["modelcontextprotocol", "MCP"],
        ],
        note: "Go, MCP, no AI",
      },
      { name: "Done", glyph: "done", note: "Every step kept" },
    ],
    run: [
      { at: 0, say: "You type: list all files in frontend." },
      { at: 1, say: "The AI writes a plan, and its job is over." },
      { at: 2, say: "You read the plan and say yes." },
      { at: 3, say: "The steps run on your own computer, in order." },
      { at: 4, say: "Finished, and you can check every step.", mood: "good" },
    ],
    twist: {
      ask: "What if you say no?",
      run: [
        { at: 0, say: "You type the same request." },
        { at: 1, say: "The AI writes a plan." },
        { at: 2, say: "You do not like the plan, so you say no.", mood: "bad" },
        { at: 2, say: "Nothing runs. Your computer is exactly as it was.", mood: "good" },
      ],
    },
  },
  {
    slug: "ask-cimba-tests",
    name: "Test the AI",
    send: "Send a test question",
    stops: [
      { name: "Question", glyph: "ask", note: "With the right answer" },
      { name: "Cimba", logos: [["java-2", "Java"]], note: "Answers for real" },
      { name: "AI judge", glyph: "judge", note: "A second AI" },
      { name: "Report", logos: [["githubactions-2", "GitHub Actions"]], note: "GitHub Actions" },
      { name: "Team", logos: [["slack", "Slack"]], note: "Slack" },
    ],
    run: [
      { at: 0, say: "A test question goes in, with the right answer attached." },
      { at: 1, say: "Cimba answers it for real." },
      { at: 2, say: "A second AI compares the meaning, not the exact words." },
      { at: 3, say: "It passed, so it goes in the report." },
      { at: 4, say: "The team gets the result in chat.", mood: "good" },
    ],
    twist: {
      ask: "What if the answer is wrong?",
      run: [
        { at: 1, say: "This time Cimba gets it wrong." },
        { at: 2, say: "The judge sees that the meaning does not match.", mood: "bad" },
        { at: 3, say: "It goes on the list of failures." },
        { at: 4, say: "The team hears about it in chat." },
        { at: 1, say: "After a fix, only the failed questions run again." },
        { at: 2, say: "Now it passes.", mood: "good" },
      ],
    },
  },
];
