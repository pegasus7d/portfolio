import type { Filled } from "@/lib/list";

/** What the shop in Workspace.tsx is made of: its steps, apps, people and questions. All of it is made up. */
export const STEPS: Filled<{ name: string; todo: string; built: string }> = [
  {
    name: "Connect",
    todo: "Connect the shop's apps.",
    built: "I built the integrations pages and the first import, with live progress.",
  },
  {
    name: "Ask",
    todo: "Ask the shop a question.",
    built: "I built the assistant that answers in plain English, with the same numbers as the dashboard.",
  },
  {
    name: "Approve",
    todo: "The AI wrote a message. Change it if you like, then approve.",
    built: "I built the review step. Nothing is changed or sent until a person says yes.",
  },
  {
    name: "Send",
    todo: "Switch off server A while it is sending.",
    built: "I built delivery that survives a crash: another server carries on, in order, with no message sent twice.",
  },
  {
    name: "Results",
    todo: "Refresh the dashboard.",
    built: "I built dashboards that refresh from live business data without paying for the AI again.",
  },
];
export const APPS = [
  ["shopify-2", "Shopify", "Orders and customers"],
  ["quickbooks", "QuickBooks", "Payments"],
  ["whatsapp", "WhatsApp", "Messages to customers"],
];
export const PEOPLE = ["Asha", "Ben", "Carla", "Dev", "Elena", "Farid"];
export const QUESTIONS = [
  {
    ask: "Which regulars have not ordered this month?",
    say: "Six regulars have not ordered this month. Together they usually spend $540.",
    bars: [
      ["Asha", 120],
      ["Ben", 105],
      ["Carla", 95],
      ["Dev", 85],
      ["Elena", 75],
      ["Farid", 60],
    ],
  },
  {
    ask: "What sold best this week?",
    say: "Maple candles sold best this week, with 48 sold. Six regulars who love them have not ordered yet.",
    bars: [
      ["Candles", 48],
      ["Mugs", 31],
      ["Throws", 22],
      ["Soap", 18],
      ["Cards", 11],
      ["Trays", 7],
    ],
  },
] as const;
export const DRAFT = "Hi {name}, we miss you at Maple & Co! Here is 10% off your next order.";
