import type { Filled } from "@/lib/list";
import { FACTS } from "@/lib/facts";

/** What a recruiter might be hiring for, and the skills that go with it */
export const ROLES: Filled<{ name: string; needs: string[] }> = [
  { name: "Backend", needs: ["Java", "PostgreSQL", "Redis", "REST APIs"] },
  { name: "AI engineer", needs: ["Python", "Java", "PostgreSQL", "CI/CD"] },
  { name: "Full stack", needs: ["React", "TypeScript", "PostgreSQL", "REST APIs"] },
  { name: "Platform", needs: ["Kubernetes", "Docker", "Redis", "CI/CD"] },
];

/** The picture on a crate. Skills with no logo get a short word instead. */
export const FACES: Partial<Record<string, string>> = {
  Java: "java-2",
  Python: "python",
  Go: "go-2",
  TypeScript: "typescript",
  React: "react",
  "Node.js": "nodejs",
  ECharts: "apacheecharts",
  PostgreSQL: "postgresql-2",
  Redis: "redis",
  DuckDB: "duckdb",
  Azure: "microsoftazure",
  Docker: "docker",
  Kubernetes: "kubernetes-2",
  "Tailwind CSS": "tailwindcss",
  "CI/CD": "githubactions-2",
};
export const SHORT: Partial<Record<string, string>> = {
  "REST APIs": "API",
  SQL: "SQL",
  "Distributed Systems": "Many",
  "System Design": "Plan",
  "Event-Driven Workers": "Queue",
  BullMQ: "Queue",
};

/** What each skill did in each project, in plain words. Everything here is on the project's own page or in my work history. */
const WHY: Partial<Record<string, Partial<Record<string, string>>>> = {
  cimba: {
    Java: "Runs the server behind the workspace.",
    React: "The screens people work in.",
    Redis: "Remembers recent answers, so the chat app is faster.",
    DuckDB: "Reads uploaded CSV and Excel files when a question needs them.",
    SQL: "Questions to the database are checked before they run.",
  },
  integrations: {
    Java: "Runs the one engine every connection shares.",
    "REST APIs": "How it talks to apps like Shopify and Google Ads.",
    SQL: "How it asks databases like BigQuery and Snowflake.",
  },
  "ask-cimba-tests": {
    Java: "The program that runs every test.",
    "CI/CD": "Runs the tests by themselves, on GitHub Actions.",
  },
  "usage-insights": {
    Java: "The server behind the numbers.",
    React: `The dashboard that ${FACTS.customers} customers use.`,
    ECharts: "Draws the charts.",
    Redis: "Keeps signing in quick.",
    DuckDB: "Reads data brought in from Google Sheets.",
    "REST APIs": "Brings the numbers to the dashboard.",
    Azure: "The search system I moved customers to, with zero downtime.",
  },
  intentflow: {
    Go: "Runs the plan, with several steps at the same time.",
    PostgreSQL: "Keeps accounts and who may do what.",
    "REST APIs": "Lets other programs use it too.",
    "CI/CD": "Checks, tests and builds run by themselves.",
    "System Design": "Planning and running are kept apart, so you can check in between.",
  },
  "command-center": { TypeScript: "The page you work in.", Python: "Collects what every AI worker is doing." },
  "distributed-encode": {
    Kubernetes: "Runs the machines that do the work.",
    Docker: "Packs each part so it runs the same everywhere.",
    Redis: "Holds the line of videos that are waiting.",
    BullMQ: "Hands the next piece to a free machine.",
    "Distributed Systems": "Shares the work between up to five machines.",
    "Event-Driven Workers": "Machines switch on when work arrives.",
  },
};
export const why = (slug: string, skill: string) => WHY[slug]?.[skill] ?? "Used in this project.";
export const hasWhy = (slug: string, skill: string) => Boolean(WHY[slug]?.[skill]);
