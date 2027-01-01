import { FACTS } from "@/lib/facts";

/** One moment of a guided run: what is pressed (or slid), and what it means in plain words */
interface Moment {
  press?: string;
  slide?: number;
  say: string;
  look: number;
  /** Only when this step shows its result somewhere else */ shows?: string;
}
export interface Tour {
  moments: Moment[];
  meaning: string;
  /** Where the result of each step shows, so the page can keep it in view */ shows: string;
}

export const TOURS = {
  cimba: {
    shows: ".tale-stage",
    moments: [
      { press: "Who stopped", say: "The owner asks in plain English. No spreadsheet and no code.", look: 2600 },
      { press: "Not Elena", say: "The AI suggests, and a person knows better.", look: 2200 },
      { press: "Yes, send", say: "Nothing goes out without a yes.", look: 2600 },
      {
        press: "Look again",
        say: "Half way a server stops, and another one takes over. Who will come back?",
        look: 2600,
      },
    ],
    meaning: "A shop owner goes from a question to a finished job in one place, and stays in control the whole way.",
  },
  integrations: {
    shows: ".tale-stage",
    moments: [
      { press: "The beach", say: "Most people would pick this one.", look: 2800 },
      { press: "Ask my shop", say: "Now one question uses both apps.", look: 5600 },
      { press: "Make all", say: "And if somebody asks for too much?", look: 2600 },
    ],
    meaning: "The AI can use a company's real data, and the company decides exactly what it may touch.",
  },
  "ask-cimba-tests": {
    shows: ".jd",
    moments: [
      { press: "Right", say: "Two answers can look different and mean the same thing.", look: 3000 },
      { press: "Next answer", say: "Next one.", look: 1600 },
      { press: "Mostly right", say: "Sometimes an answer is nearly right.", look: 3000 },
      { press: "Next answer", say: "And one more.", look: 1600 },
      { press: "Wrong", say: "This one sounds sure of itself. It is still wrong.", look: 3000 },
      { press: "Run the full", say: "A second AI does this for every question, so nobody has to.", look: 3200 },
      { press: "Run only", say: "Two failed. Only those two run again.", look: 2400 },
    ],
    meaning: "Mistakes are found before customers see them, without a person reading every answer.",
  },
  "usage-insights": {
    shows: ".tale-stage",
    moments: [
      { press: "Look at Thursday", say: "One day cost four times as much as the others.", look: 2600 },
      { press: "Then who", say: "The dashboard shows people, failures and cost side by side.", look: 4600 },
      { press: "Alert me", say: "Nobody wants to look at charts all day.", look: 2200 },
      { press: "One week later", say: "The same thing happens again.", look: 3600 },
    ],
    meaning: "A company can see what its AI costs and when it goes wrong, and hears about it before the bill comes.",
  },
  intentflow: {
    shows: ".tale-stage",
    moments: [
      { press: "Make a plan", say: "One sentence becomes a list of steps you can read.", look: 3600 },
      { press: "No, keep both", say: "Nothing has happened yet, so a no costs nothing.", look: 3600 },
      { press: "Yes, do it", say: "The same plan, step by step, with no AI from here on.", look: 2600 },
    ],
    meaning: "You see exactly what the AI is about to do on your computer, and you can say no.",
  },
  "command-center": {
    shows: ".ck-jobs",
    moments: [
      { press: "Write tests", say: "You give a second AI helper something to do.", look: 1600 },
      {
        press: "Send",
        say: "You watch the progress and the cost. When it is done, it asks before sending.",
        look: 2600,
      },
    ],
    meaning: "You can hand work to several AI helpers and still know what they do and what they cost.",
  },
  "distributed-encode": {
    shows: ".ec-farm",
    moments: [
      { press: "Rush hour", say: "Many videos arrive at once, so more machines switch on.", look: 5200 },
      { press: "Off", say: "Without this, all five stay on, even with nothing to do.", look: 5200 },
      { press: "Scaling on", say: "Switched back on, the extra machines turn themselves off.", look: 3600 },
    ],
    meaning: `The work gets done, and nobody pays for machines that sit and wait. Idle time fell by ${FACTS.idleLess}%.`,
  },
  "ai-video-studio": {
    shows: ".rr",
    moments: [
      { press: "@edit", say: "The film is finished. You change one small thing.", look: 1500 },
      { press: "Pull the plug", say: "Half way through, the computer crashes.", look: 2600 },
      { press: "Carry on", say: "It carries on from that step. Nothing before it is done again.", look: 4200 },
    ],
    meaning: "A small change or a crash means redoing one part, not the whole film.",
  },
  "building-intentflow": {
    shows: ".lp",
    moments: [
      { press: "Run both", say: "The same task, given to both.", look: 3000 },
      { press: "Run both", say: "Again. The one on the left takes a different route each time.", look: 3400 },
    ],
    meaning: "When the steps are the same every time, you can trust the result.",
  },
  "ask-cimba-test-infra": {
    shows: ".mf",
    moments: [
      { press: "Add a sixth", say: "Before: one more AI company meant 11 more files.", look: 2800 },
      { press: "Merge the copies", say: "So the copies become one shared set.", look: 3200 },
    ],
    meaning: "Adding a new AI company now takes one small file, so nobody has to copy and check the rest.",
  },
  skills: {
    shows: ".cs-screen",
    moments: [
      {
        press: "Double-check",
        say: "One helper looks for problems, and a second tries to prove it wrong.",
        look: 4200,
      },
      { press: "Write my standup", say: "Another writes the daily update from the day's work.", look: 4200 },
    ],
    meaning: "Jobs that came back every day now take one command.",
  },
} satisfies Record<string, Tour>;
export type TourName = keyof typeof TOURS;
/** Not every project or post has a tour */
export const isTour = (name: string): name is TourName => name in TOURS;
