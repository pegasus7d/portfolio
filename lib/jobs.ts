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
      "Open-source and project work as the bridge into production engineering.",
    ],
    logo: LOGOS.iit,
  },
  {
    id: "role:onelot",
    company: "OneLot",
    jobTitle: "Software Engineer Intern",
    period: "Dec 2023 to Apr 2024",
    impact: `Improved data quality across ${FACTS.applications} applications.`,
    highlights: [
      "Streamlined onboarding and KYC processing with validated Node.js APIs and consistent error handling.",
      "Built a guided multi-step React workflow with persistent state and inline validation, preventing data loss during navigation.",
      "Unified 3 verification methods in one workflow: ID upload, selfie capture and document submission.",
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
      "Architected a 3-tier distributed encoding pipeline, using Redis and BullMQ to spread 10–20 concurrent jobs across workers.",
      `Implemented KEDA autoscaling on queue depth, scaling workers from 1 to ${FACTS.workers}.`,
      "Removed redundant media copies between workers using NFS shared storage.",
      "Eliminated A/V sync failures by redesigning chunked-media processing with FFmpeg split-and-stitch.",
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
      `Delivered ${FACTS.customers} enterprise customers first-time visibility into agent latency, failures and LLM spend, via a React dashboard, end to end.`,
      `Reduced p99 user-lookup latency from ${FACTS.lookupBefore} to ${FACTS.lookupAfter} ms by removing a redundant service hop, and moved the list endpoint to server-side pagination.`,
      "Rebuilt file ingestion to run CSV/XLSX asynchronously on DuckDB and S3.",
      `Designed LLM output-quality regression testing: ${FACTS.tests} cases across ${FACTS.providers} providers with an LLM-as-judge validator and split CI.`,
      `Cut over vector search from Pinecone to Azure AI Search, agent by agent, with zero downtime for all ${FACTS.customers} customers.`,
      `Raised analytics backend test coverage from ${FACTS.coverageBefore}% to ${FACTS.coverageAfter}%, then refactored with zero regressions.`,
    ],
    logo: LOGOS.cimba,
  },
];
