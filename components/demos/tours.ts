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
    shows: ".ws-pane",
    moments: [
      { press: "Connect all", say: "A shop connects the apps it already uses.", look: 600 },
      { press: "Ask a question", say: "Its data is ready to answer questions.", look: 700 },
      { press: "Which regulars", say: "The owner asks in plain English. No spreadsheet and no code.", look: 3200 },
      { press: "Write to them", say: "The AI found six customers. It offers to write to them.", look: 2400 },
      { press: "Farid", say: "The owner decides who gets it. The AI only suggests.", look: 1800 },
      { press: "Approve and", say: "Nothing is sent until a person says yes.", look: 2600 },
      { press: "Switch off", say: "Now something breaks: a server is switched off half way.", look: 1800 },
      { press: "See the results", say: "The other server took over. Everyone got one message, not two.", look: 2400 },
    ],
    meaning: "A shop owner goes from a question to a finished job in one place, and stays in control the whole way.",
  },
  integrations: {
    shows: ".sb-hub",
    moments: [
      { press: "Google Ads", say: "A company connects the place it buys ads.", look: 2600 },
      { press: "Shopify", say: "Then its shop. Now one question can use both.", look: 3200 },
      { press: "Ask it to change", say: "Someone asks the AI to change something in the shop.", look: 2400 },
      { press: "Change Shopify", say: "It was not allowed to. Only an admin can switch that on.", look: 2400 },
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
    shows: ".wk-chart",
    moments: [
      { slide: 0.12, say: "This is a week of a company using its AI.", look: 1400 },
      { slide: 0.36, say: "Monday and Tuesday look normal.", look: 1400 },
      { slide: -1, say: "Thursday afternoon: answers got slow and tasks failed.", look: 3000 },
      { press: "Failed tasks", say: "The same moment shows up in the failures.", look: 2600 },
      { press: "Alert me", shows: ".al", say: "Next time, a message arrives before anyone has to look.", look: 2400 },
    ],
    meaning: "A company can see what its AI costs and when it goes wrong, instead of guessing.",
  },
  intentflow: {
    shows: ".cp-plan",
    moments: [
      { press: "Compile", say: "One sentence becomes a list of steps you can read.", look: 2600 },
      { press: "y Run it", say: "Nothing has happened yet. It waits for your yes.", look: 3600 },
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
