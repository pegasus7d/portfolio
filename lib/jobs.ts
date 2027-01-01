import { FACTS } from "./facts";

export interface Job {
  id: string;
  company: string;
  jobTitle: string;
  period: string;
  /** The one result that says most */
  impact: string;
  /** What I did there, the most important first */
  highlights: string[];
  logo: string;
}

/** Their logos. A new picture gets a new file name, and then it changes only here. */
export const LOGOS = {
  iit: "/logos/iitkgp-white.webp",
  onelot: "/logos/onelot-295.webp",
  ittiam: "/logos/ittiam-white-276.webp",
  cimba: "/logos/cimba-2.svg",
};

/** My degree and my jobs, oldest first: the order the boat sails in */
export const JOBS: Job[] = [
  {
    id: "role:iit",
    company: "IIT Kharagpur",
    jobTitle: "Bachelor of Science, Physics",
    period: "Nov 2021 to Apr 2025",
    impact: "A physics degree and two internships, at the same time.",
    highlights: [
      "Bachelor of Science in Physics at IIT Kharagpur (Nov 2021 to Apr 2025).",
      "Internships at OneLot and Ittiam while completing the degree.",
    ],
    logo: LOGOS.iit,
  },
  {
    id: "role:onelot",
    company: "OneLot",
    jobTitle: "Software Engineer Intern",
    period: "Dec 2023 to Apr 2024",
    impact: `A sign-up form that checks what people type, for ${FACTS.applications} applications.`,
    highlights: [
      "Built Node.js APIs for sign-up and identity checks (KYC) that check every entry and report errors in one way.",
      "Built a sign-up form in React that goes step by step, checks while you type and keeps your entries when you go back.",
      "Put three identity checks into one form: ID, selfie and documents.",
    ],
    logo: LOGOS.onelot,
  },
  {
    id: "role:ittiam",
    company: "Ittiam Systems",
    jobTitle: "Software Engineer Intern",
    period: "Jun to Jul 2024",
    impact: `Machines sit idle ${FACTS.idleLess}% less, and sound stays in sync across more than ${FACTS.videos} videos.`,
    highlights: [
      "Built a video encoding system in three layers. Redis and BullMQ share 10 to 20 jobs between the machines.",
      `KEDA looks at the queue and switches on 1 to ${FACTS.workers} workers.`,
      "All workers read the videos from one shared NFS storage, so they no longer copy them to each other.",
      "Fixed sound that ran out of step with the picture, by changing how FFmpeg cuts videos and joins them again.",
      "Built a 5-service Kubernetes dev stack on Minikube, halving environment setup time.",
    ],
    logo: LOGOS.ittiam,
  },
  {
    id: "role:cimba",
    company: "Cimba.ai",
    jobTitle: "Software Engineer",
    period: "May 2025 to now",
    impact: `Finding a user is nearly four times faster, and builds take ${FACTS.buildAfter} minutes instead of ${FACTS.buildBefore}.`,
    highlights: [
      `Built the React dashboard where ${FACTS.customers} enterprise customers saw for the first time how fast their AI agents answer, what fails and what it costs.`,
      `Finding a user took ${FACTS.lookupBefore} ms in the slowest 1% of searches, and now takes ${FACTS.lookupAfter}. I removed a stop at a service it did not need, and the server now sends the list page by page.`,
      "Rebuilt file ingestion to run CSV/XLSX asynchronously on DuckDB and S3.",
      `Designed LLM output-quality regression testing: ${FACTS.tests} cases across ${FACTS.providers} providers with an LLM-as-judge validator and split CI.`,
      `Cut over vector search from Pinecone to Azure AI Search, agent by agent, with zero downtime for all ${FACTS.customers} customers.`,
      `Raised analytics backend test coverage from ${FACTS.coverageBefore}% to ${FACTS.coverageAfter}%, then refactored with zero regressions.`,
    ],
    logo: LOGOS.cimba,
  },
];
