/**
 * System-architecture graph: technologies and relationships.
 * Every node uses a checked-in SVG under public/icons (same basename as `id`).
 * The canvas does not load remote logo URLs.
 * Node set is grounded in resume / roles (graph.ts) and shipped-work notes
 * (Usage Insights, Ask Cimba tests, vector DB migration, Ittiam pipelines, etc.).
 */

export interface SystemNode {
  id: string;
  label: string;
  brandColor: string;
  usage: string;
  impact: string;
  motionScale?: number;
  /** Checked-in file under public/icons/{id}.svg */
  logoUrl: string;
}

export interface SystemEdge {
  source: string;
  target: string;
  label?: string;
}

export interface SystemGraphData {
  nodes: SystemNode[];
  edges: SystemEdge[];
}

/** Every technology belongs to one group; the map draws each group as its own cluster. */
export const SYSTEM_GROUPS: { label: string; ids: string[] }[] = [
  { label: "AI", ids: ["claude", "cursor", "chatgpt", "googlegemini", "deepseek", "ollama", "modelcontextprotocol"] },
  { label: "Frontend", ids: ["typescript", "react", "nextdotjs", "tailwindcss", "framer", "apacheecharts", "playwright", "vercel"] },
  { label: "Backend", ids: ["java", "spring", "go", "rust", "python", "nodejs", "bun", "ffmpeg"] },
  { label: "Data", ids: ["postgresql", "redis", "duckdb", "sqlite", "apachekafka", "microsoftazure", "amazons3"] },
  { label: "Infrastructure", ids: ["docker", "kubernetes", "keda", "azuredevops", "githubactions", "prometheus", "snyk", "slack"] },
];

/** Below this width the clusters stack, four icons to a row. */
const WIDE = 760;
const PHONE_COLS = 4;
const PHONE_ROW = 84;
const PHONE_TITLE = 40;

const MOVE = 1;

export function buildSystemGraph(): SystemGraphData {
  const nodes: SystemNode[] = [
    {
      id: "claude",
      label: "Claude",
      brandColor: "D4A574",
      logoUrl: "/icons/claude.svg",
      usage:
        "Architecture notes, refactors, and test design via Anthropic’s models in Cursor and internal tooling workflows.",
      impact: "Faster iteration on complex code paths with a second opinion that respects system constraints.",
      motionScale: MOVE,
    },
    {
      id: "cursor",
      label: "Cursor",
      brandColor: "F5F5F5",
      logoUrl: "/icons/cursor.svg",
      usage:
        "Primary IDE: multi-file edits, AI-assisted navigation, and tight loops between implementation and review.",
      impact: "Ship smaller, safer diffs by keeping context and repo structure in view.",
      motionScale: MOVE,
    },
    {
      id: "kubernetes",
      label: "Kubernetes",
      brandColor: "326CE5",
      logoUrl: "/icons/kubernetes.svg",
      usage:
        "A 5-service dev stack on Minikube at Ittiam, running KEDA-scaled media pipelines.",
      impact: "Repeatable deployments and autoscaling without sacrificing observability.",
    },
    {
      id: "keda",
      label: "KEDA",
      brandColor: "326CE5",
      logoUrl: "/icons/keda.svg",
      usage:
        "Event-driven autoscaling for distributed encode and media pipelines (Ittiam) so workers track real queue depth.",
      impact: "Less idle compute while keeping throughput aligned with load.",
    },
    {
      id: "docker",
      label: "Docker",
      brandColor: "2496ED",
      logoUrl: "/icons/docker.svg",
      usage:
        "Container images for services, local parity with prod, and CI build artifacts across internships and full-time roles.",
      impact: "Faster onboarding and fewer environment-specific bugs.",
    },
    {
      id: "ffmpeg",
      label: "FFmpeg",
      brandColor: "007808",
      logoUrl: "/icons/ffmpeg.svg",
      usage:
        "Video encode pipelines and A/V sync work in distributed media processing (Ittiam internship).",
      impact: "Reliable media paths under autoscaling and varied input formats.",
    },
    {
      id: "apachekafka",
      label: "Kafka",
      brandColor: "231F20",
      logoUrl: "/icons/apachekafka.svg",
      usage:
        "Event-driven boundaries: async ingestion, decoupled consumers, and backpressure-aware pipelines in analytics-style systems.",
      impact: "Scalable throughput with clear ownership between producers and consumers.",
    },
    {
      id: "redis",
      label: "Redis",
      brandColor: "DC382D",
      logoUrl: "/icons/redis.svg",
      usage:
        "Caching layers, rate limits, and session-style state at Cimba and earlier stacks; paired with Postgres for durability.",
      impact: "Lower latency hot paths and predictable load on primary stores.",
    },
    {
      id: "postgresql",
      label: "PostgreSQL",
      brandColor: "4169E1",
      logoUrl: "/icons/postgresql.svg",
      usage:
        "Primary relational store for analytics entities, billing-adjacent data, and structured agent metrics.",
      impact: "Strong consistency where it matters; SQL for ad-hoc analysis and migrations.",
    },
    {
      id: "duckdb",
      label: "DuckDB",
      brandColor: "FFF000",
      logoUrl: "/icons/duckdb.svg",
      usage:
        "Analytical stages and Google Sheets–adjacent data fixes in agentic / reporting flows (internal pipelines).",
      impact: "Fast local analytics without standing up another heavy warehouse for every experiment.",
    },
    {
      id: "go",
      label: "Go",
      brandColor: "00ADD8",
      logoUrl: "/icons/go.svg",
      usage:
        "Backend services, concurrency-heavy workers, and tooling where static binaries and performance win.",
      impact: "Simple deployment story and efficient use of machine resources.",
    },
    {
      id: "java",
      label: "Java",
      brandColor: "437291",
      logoUrl: "/icons/java.svg",
      usage:
        "Primary backend at Cimba: analytics APIs, agentic workflows, MCP OAuth, async KB indexing, and Ask Cimba test infrastructure in the JVM.",
      impact: "Stable ecosystem for long-lived production systems and multi-service test runners.",
    },
    {
      id: "spring",
      label: "Spring",
      brandColor: "6DB33F",
      logoUrl: "/icons/spring.svg",
      usage:
        "Spring-style services and enterprise patterns on the JVM stack alongside observability and data integrations.",
      impact: "Familiar patterns for teams shipping large, evolving backends.",
    },
    {
      id: "typescript",
      label: "TypeScript",
      brandColor: "3178C6",
      logoUrl: "/icons/typescript.svg",
      usage:
        "Typed React/Next surfaces, shared API types, and safer refactors across full-stack features.",
      impact: "Fewer runtime surprises when UI and backend evolve together.",
    },
    {
      id: "react",
      label: "React",
      brandColor: "61DAFB",
      logoUrl: "/icons/react.svg",
      usage:
        "Dashboards, internal tools, and product UI wired to backend APIs and real-time-ish updates.",
      impact: "Composable UI that teams can extend without rewriting foundations.",
      motionScale: MOVE,
    },
    {
      id: "nextdotjs",
      label: "Next.js",
      brandColor: "000000",
      logoUrl: "/icons/nextdotjs.svg",
      usage:
        "SSR-heavy product surfaces (e.g. OneLot internship) and patterns that carry into modern React delivery.",
      impact: "SEO-friendly pages and clear server/client boundaries where they matter.",
    },
    {
      id: "nodejs",
      label: "Node.js",
      brandColor: "5FA04E",
      logoUrl: "/icons/nodejs.svg",
      usage:
        "Next.js servers, build tooling, and JavaScript-side integration tests alongside Go and JVM services.",
      impact: "One mental model from SSR routes to API handlers and shared types.",
      motionScale: MOVE,
    },
    {
      id: "playwright",
      label: "Playwright",
      brandColor: "2D4552",
      logoUrl: "/icons/playwright.svg",
      usage:
        "End-to-end UI coverage with Playwright for agent builder, tables, Usage Insights, and regression gates in CI.",
      impact: "Catch UI regressions before they reach production releases.",
    },
    {
      id: "apacheecharts",
      label: "ECharts",
      brandColor: "AA3440",
      logoUrl: "/icons/apacheecharts.svg",
      usage:
        "Usage Insights dashboards: token, latency, failure, and distribution charts wired to unified analytics APIs.",
      impact: "Operators see KPIs and trends without leaving the product.",
    },
    {
      id: "slack",
      label: "Slack",
      brandColor: "4A154B",
      logoUrl: "/icons/slack.svg",
      usage:
        "Team workflows (OneLot), multi-channel LLM test reports, and failure notifications routed for fast debugging.",
      impact: "Human-in-the-loop signals land where engineers already work.",
    },
    {
      id: "azuredevops",
      label: "Azure DevOps",
      brandColor: "0078D7",
      logoUrl: "/icons/azuredevops.svg",
      usage:
        "Azure DevOps pipelines for Ask Cimba and provider-based LLM test runs with centralized config and Slack routing.",
      impact: "Repeatable CI for five+ model providers without copy-paste YAML per provider.",
    },
    {
      id: "microsoftazure",
      label: "Azure",
      brandColor: "0078D4",
      logoUrl: "/icons/microsoftazure.svg",
      usage:
        "Azure AI Search for vector workloads, migration off legacy vector DBs, and cloud-side agent/KB infrastructure.",
      impact: "Managed search and vector paths that scale with production agent traffic.",
    },
    {
      id: "chatgpt",
      label: "ChatGPT",
      brandColor: "10A37F",
      logoUrl: "/icons/chatgpt.svg",
      usage:
        "Exploration, drafting, and quick API/schema experiments before hardening flows in production agent code.",
      impact: "Short feedback loops on unfamiliar domains without skipping engineering rigor later.",
      motionScale: MOVE,
    },
    {
      id: "googlegemini",
      label: "Gemini",
      brandColor: "8E75B2",
      logoUrl: "/icons/googlegemini.svg",
      usage:
        "Provider-based LLM test matrix alongside OpenAI, Claude, Azure OpenAI, and DeepSeek in CI.",
      impact: "Confidence that agent behavior holds across vendors before ship.",
    },
    {
      id: "deepseek",
      label: "DeepSeek",
      brandColor: "4D6BFE",
      logoUrl: "/icons/deepseek.svg",
      usage:
        "DeepSeek in the same provider matrix as OpenAI, Claude, and Gemini — config-driven cases shared across models.",
      impact: "Adding a provider is mostly config, not duplicating every scenario file.",
    },
    {
      id: "prometheus",
      label: "Prometheus",
      brandColor: "E6522C",
      logoUrl: "/icons/prometheus.svg",
      usage:
        "Metrics collection, SLO-oriented dashboards, and alerting hooks for services under load.",
      impact: "Visibility into latency, errors, and saturation before users notice.",
    },
    {
      id: "snyk",
      label: "Snyk",
      brandColor: "4C4A73",
      logoUrl: "/icons/snyk.svg",
      usage:
        "Dependency and security scanning gates in Java and TypeScript repos (recurring in sprint notes).",
      impact: "Fewer vulnerable packages slipping through to production branches.",
    },
    {
      id: "ollama",
      label: "Ollama",
      brandColor: "FFFFFF",
      logoUrl: "/icons/ollama.svg",
      usage: "Runs the language models in AI Video Studio on the laptop itself.",
      impact: "Scripts and edits are written with no API keys and no per-minute cost.",
    },
    {
      id: "modelcontextprotocol",
      label: "MCP",
      brandColor: "C8C8D0",
      logoUrl: "/icons/modelcontextprotocol.svg",
      usage: "Tool discovery and execution in IntentFlow, with separate servers and tokens for each user.",
      impact: "The planner knows which tools exist before it writes a plan.",
    },
    {
      id: "tailwindcss",
      label: "Tailwind CSS",
      brandColor: "06B6D4",
      logoUrl: "/icons/tailwindcss.svg",
      usage: "Styling for this portfolio: one type scale and an 8-point spacing grid.",
      impact: "Every page shares the same sizes and spacing.",
    },
    {
      id: "framer",
      label: "Framer Motion",
      brandColor: "0055FF",
      logoUrl: "/icons/framer.svg",
      usage: "Spring animations on this portfolio: the menu highlight, mobile menu and project cards.",
      impact: "Motion that can be interrupted and respects reduced-motion settings.",
    },
    {
      id: "vercel",
      label: "Vercel",
      brandColor: "FFFFFF",
      logoUrl: "/icons/vercel.svg",
      usage: "Hosts this portfolio and deploys it from the main branch.",
      impact: "A push to main is live in about a minute.",
    },
    {
      id: "rust",
      label: "Rust",
      brandColor: "CE422B",
      logoUrl: "/icons/rust.svg",
      usage: "The Command Center backend: an axum API with a job queue and live server-sent events.",
      impact: "Live status for every session without polling.",
    },
    {
      id: "python",
      label: "Python",
      brandColor: "3776AB",
      logoUrl: "/icons/python.svg",
      usage: "AI Video Studio model sidecars, and the engine that collects data for Command Center.",
      impact: "Model code stays separate from the app that drives it.",
    },
    {
      id: "bun",
      label: "Bun",
      brandColor: "FBF0DF",
      logoUrl: "/icons/bun.svg",
      usage: "Runs the TypeScript pipeline, command line and API in AI Video Studio.",
      impact: "One fast runtime for the whole orchestrator.",
    },
    {
      id: "sqlite",
      label: "SQLite",
      brandColor: "0F80CC",
      logoUrl: "/icons/sqlite.svg",
      usage: "Append-only run history in AI Video Studio.",
      impact: "A crashed render picks up where it stopped.",
    },
    {
      id: "amazons3",
      label: "Amazon S3",
      brandColor: "569A31",
      logoUrl: "/icons/amazons3.svg",
      usage: "File ingestion at Cimba.ai: CSV and XLSX files processed asynchronously with DuckDB.",
      impact: "A simpler data path with less processing overhead.",
    },
    {
      id: "githubactions",
      label: "GitHub Actions",
      brandColor: "2088FF",
      logoUrl: "/icons/githubactions.svg",
      usage: "Lint, test and build checks for IntentFlow.",
      impact: "Problems are caught before code is merged.",
    },
  ];

  const edges: SystemEdge[] = [
    { source: "cursor", target: "typescript", label: "IDE" },
    { source: "cursor", target: "claude", label: "assist" },
    { source: "claude", target: "typescript", label: "refine" },
    { source: "claude", target: "java", label: "design" },
    { source: "chatgpt", target: "java", label: "models" },
    { source: "chatgpt", target: "typescript", label: "explore" },
    { source: "googlegemini", target: "java", label: "eval" },
    { source: "deepseek", target: "java", label: "eval" },
    { source: "nodejs", target: "typescript", label: "runtime" },
    { source: "nodejs", target: "react", label: "SSR" },
    { source: "nextdotjs", target: "nodejs", label: "app" },
    { source: "nextdotjs", target: "react", label: "UI" },
    { source: "nextdotjs", target: "typescript", label: "types" },
    { source: "typescript", target: "react", label: "UI" },
    { source: "react", target: "java", label: "APIs" },
    { source: "playwright", target: "react", label: "E2E" },
    { source: "playwright", target: "nextdotjs", label: "E2E" },
    { source: "apacheecharts", target: "react", label: "charts" },
    { source: "apacheecharts", target: "typescript", label: "data" },
    { source: "slack", target: "java", label: "notify" },
    { source: "slack", target: "react", label: "ops UI" },
    { source: "slack", target: "azuredevops", label: "CI" },
    { source: "azuredevops", target: "kubernetes", label: "deploy" },
    { source: "azuredevops", target: "java", label: "build" },
    { source: "snyk", target: "java", label: "scan" },
    { source: "snyk", target: "typescript", label: "scan" },
    { source: "spring", target: "java", label: "framework" },
    { source: "keda", target: "kubernetes", label: "scale" },
    { source: "ffmpeg", target: "docker", label: "media" },
    { source: "duckdb", target: "postgresql", label: "analytics" },
    { source: "microsoftazure", target: "postgresql", label: "data" },
    { source: "kubernetes", target: "docker", label: "workloads" },
    { source: "kubernetes", target: "go", label: "deploy" },
    { source: "docker", target: "go", label: "images" },
    { source: "go", target: "redis", label: "cache" },
    { source: "go", target: "postgresql", label: "store" },
    { source: "java", target: "postgresql", label: "data" },
    { source: "java", target: "redis", label: "cache" },
    { source: "apachekafka", target: "postgresql", label: "consume" },
    { source: "apachekafka", target: "redis", label: "buffers" },
    {
      source: "microsoftazure",
      target: "java",
      label: "cloud · Azure OAI",
    },
    { source: "prometheus", target: "kubernetes", label: "observe" },
    { source: "ollama", target: "python", label: "models" },
    { source: "modelcontextprotocol", target: "go", label: "tools" },
    { source: "modelcontextprotocol", target: "claude", label: "tools" },
    { source: "tailwindcss", target: "react", label: "styles" },
    { source: "framer", target: "react", label: "motion" },
    { source: "vercel", target: "nextdotjs", label: "hosts" },
    { source: "rust", target: "nextdotjs", label: "API" },
    { source: "python", target: "rust", label: "data" },
    { source: "python", target: "bun", label: "sidecar" },
    { source: "bun", target: "typescript", label: "runtime" },
    { source: "bun", target: "sqlite", label: "history" },
    { source: "bun", target: "ffmpeg", label: "render" },
    { source: "amazons3", target: "duckdb", label: "files" },
    { source: "amazons3", target: "java", label: "ingest" },
    { source: "githubactions", target: "go", label: "CI" },
  ];

  return { nodes, edges };
}

/** Height the map needs at a given width. */
export function mapHeight(w: number): number {
  if (w >= WIDE) return 520;
  return SYSTEM_GROUPS.reduce(
    (sum, g) => sum + PHONE_TITLE + Math.ceil(g.ids.length / PHONE_COLS) * PHONE_ROW,
    24,
  );
}

/** Where each group's title sits, and where its icons go. */
export function layoutGroups(w: number, h: number) {
  const icons = new Map<string, { x: number; y: number }>();
  const titles: { label: string; x: number; y: number }[] = [];
  if (w >= WIDE) {
    const groupW = w / SYSTEM_GROUPS.length;
    const row = (h - 104) / 4;
    SYSTEM_GROUPS.forEach((g, gi) => {
      titles.push({ label: g.label, x: groupW * (gi + 0.5), y: 32 });
      g.ids.forEach((id, i) => {
        const alone = i === g.ids.length - 1 && i % 2 === 0;
        icons.set(id, {
          x: groupW * (gi + (alone ? 0.5 : i % 2 ? 0.74 : 0.26)),
          y: 96 + Math.floor(i / 2) * row,
        });
      });
    });
  } else {
    let y = 16;
    for (const g of SYSTEM_GROUPS) {
      titles.push({ label: g.label, x: w / 2, y: y + 8 });
      y += PHONE_TITLE;
      g.ids.forEach((id, i) => {
        const r = Math.floor(i / PHONE_COLS);
        const inRow = Math.min(PHONE_COLS, g.ids.length - r * PHONE_COLS);
        const col = (i % PHONE_COLS) + (PHONE_COLS - inRow) / 2;
        icons.set(id, { x: (w / PHONE_COLS) * (col + 0.5), y: y + 24 + r * PHONE_ROW });
      });
      y += Math.ceil(g.ids.length / PHONE_COLS) * PHONE_ROW;
    }
  }
  return { icons, titles };
}

export function layoutPosition(id: string, w: number, h: number): { x: number; y: number } {
  return layoutGroups(w, h).icons.get(id) ?? { x: w * 0.5, y: h * 0.5 };
}
