import { getAllProjects, getAllPosts } from "./content";
import { STORY_NODE_IDS, STORY_EDGES } from "./graph-types";
import type { GraphNode, GraphLink, GraphData, BadgeKind } from "./graph-types";

export type { NodeType, GraphNode, GraphLink, GraphData, BadgeKind, LinkKind } from "./graph-types";
export { STORY_NODE_IDS, STORY_EDGES, DEFAULT_NARRATIVE } from "./graph-types";

// ── Badge assignment rules ──────────────────────────────────────

const BADGE_RULES: Record<string, BadgeKind[]> = {
  "role:cimba":               ["production", "analytics"],
  "role:ittiam":              ["scale"],
  "project:usage-insights":   ["production", "analytics"],
  "project:command-center":   ["production"],
  "project:intentflow":       ["production"],
  "project:distributed-encode": ["scale"],
};

function assignMeta(node: GraphNode): GraphNode {
  const badges = BADGE_RULES[node.id];
  return {
    ...node,
    ...(badges ? { badges } : {}),
    ...(STORY_NODE_IDS.has(node.id) ? { storyOrder: STORY_ORDER[node.id] ?? 99 } : {}),
  };
}

const STORY_ORDER: Record<string, number> = {
  "role:iit": 0,
  "role:onelot": 1,
  "role:ittiam": 1,
  "role:cimba": 2,
};

// ── Base knowledge graph ────────────────────────────────────────

export function buildGraphData(): GraphData {
  const projects = getAllProjects();
  const posts = getAllPosts();

  const nodeMap = new Map<string, GraphNode>();
  const links: GraphLink[] = [];
  const projectSlugs = new Set(projects.map((p) => p.slug));

  for (const project of projects) {
    const nodeId = `project:${project.slug}`;
    nodeMap.set(nodeId, assignMeta({
      id: nodeId,
      label: project.title,
      type: "project",
      url: `/projects/${project.slug}`,
      summary: project.summary,
      techs: project.stack,
    }));

    for (const tech of project.stack) {
      const skillId = `skill:${tech.toLowerCase()}`;
      if (!nodeMap.has(skillId)) {
        nodeMap.set(skillId, { id: skillId, label: tech, type: "skill" });
      }
      links.push({ source: nodeId, target: skillId });
    }
  }

  for (const post of posts) {
    const nodeId = `blog:${post.slug}`;
    nodeMap.set(nodeId, {
      id: nodeId,
      label: post.title,
      type: "blog",
      url: `/blog/${post.slug}`,
      summary: post.summary,
      techs: post.tags,
    });

    for (const tag of post.tags) {
      const tagLower = tag.toLowerCase();
      if (projectSlugs.has(tagLower)) {
        links.push({ source: nodeId, target: `project:${tagLower}` });
        continue;
      }
      const skillId = `skill:${tagLower}`;
      if (!nodeMap.has(skillId)) {
        nodeMap.set(skillId, { id: skillId, label: tag, type: "skill" });
      }
      links.push({ source: nodeId, target: skillId });
    }
  }

  return { nodes: Array.from(nodeMap.values()), links };
}

// ── Role data ───────────────────────────────────────────────────

interface RoleEntry {
  id: string;
  label: string;
  company: string;
  jobTitle: string;
  period: string;
  summary: string;
  impact: string;
  highlights: string[];
  skills: string[];
  projects: string[];
  context?: string;
  logo?: string;
}

const IIT_NODE: GraphNode = {
  id: "role:iit",
  label: "IIT Kharagpur",
  type: "role",
  company: "IIT Kharagpur",
  jobTitle: "Bachelors Degree",
  period: "Nov 2021 — Apr 2025",
  summary:
    "Bachelors Degree, Indian Institute of Technology, Kharagpur — built engineering skills through internships and production systems work.",
  impact: "Foundation in physics-driven problem solving and systems thinking.",
  highlights: [
    "Bachelors Degree at IIT Kharagpur (Nov 2021 — Apr 2025).",
    "Internships at OneLot and Ittiam while completing the degree.",
    "Open-source and project work as the bridge into production engineering.",
  ],
  techs: ["algorithms", "systems", "physics"],
  logo: "/logos/iitkgp-logo.jpg",
  storyOrder: 0,
};

const ROLES: RoleEntry[] = [
  {
    id: "role:cimba",
    label: "SWE @ Cimba.ai",
    company: "Cimba.ai",
    jobTitle: "Software Engineer",
    period: "May 2025 — Present",
    summary:
      "REST analytics APIs, OAuth 2.0 + Redis caching, Enrich ingestion, Azure AI Search migration, and modular Java LLM test infrastructure.",
    impact:
      "Production React/ECharts analytics with CSV export; 71% less test config duplication across five LLM providers.",
    highlights: [
      "Designed REST dispatcher and analytics endpoints (latency, tokens, failures, users, tasks) powering a production React/ECharts dashboard with CSV export.",
      "Built OAuth 2.0 entity-sharing and refresh-token flows, Redis caching, and a Google Sheets–to–DuckDB ingestion pipeline.",
      "Shipped Enrich for JSON/CSV/XLSX ingestion with async processing and agent-builder table APIs.",
      "Migrated search from Pinecone to Azure AI Search; built a Java agent runtime with async knowledge-base indexing at zero downtime.",
      "Refactored a 700-line Python LLM test suite into modular Java — 71% less config duplication and CI/CD alerts across five providers.",
    ],
    skills: ["Java", "React", "ECharts", "Redis", "DuckDB", "Azure AI Search"],
    projects: ["usage-insights"],
    logo: "/logos/cimba-logo.png",
  },
  {
    id: "role:ittiam",
    label: "SWE Intern @ Ittiam",
    company: "Ittiam Systems",
    jobTitle: "Software Engineer Intern",
    period: "Jun 2024 — Jul 2024",
    summary:
      "Fixed A/V sync in production video pipelines, built a KEDA-scaled distributed encode stack, and stood up a Minikube Kubernetes dev environment.",
    impact: "Queue-depth autoscaling for encode workers; repeatable K8s integration tests.",
    highlights: [
      "Resolved A/V sync issues in the production video pipeline with FFmpeg split-and-stitch over chunked media.",
      "Designed a 3-tier distributed encode pipeline: NFS shared storage, KEDA autoscaling, Redis/BullMQ workers on queue depth.",
      "Established a 3-component Minikube Kubernetes stack and Docker images for repeatable integration tests.",
    ],
    skills: ["FFmpeg", "Kubernetes", "Docker", "Redis", "KEDA", "BullMQ"],
    projects: ["distributed-encode"],
    context: "During IIT Kharagpur",
    logo: "/logos/ittiam-logo.png",
  },
  {
    id: "role:onelot",
    label: "SWE Intern @ OneLot",
    company: "OneLot",
    jobTitle: "Software Engineer Intern",
    period: "Dec 2023 — Apr 2024",
    summary:
      "Built a 5-step React onboarding flow with KYC verification screens and 10 Node.js endpoints for persistence and validation.",
    impact: "End-to-end onboarding and identity verification with server-side validation.",
    highlights: [
      "Designed a 5-step React onboarding flow with progress indicator, per-field validation, and state persistence across navigation.",
      "Built KYC/identity verification screens for ID upload, selfie capture, and document submission.",
      "Created 10 Node.js endpoints to persist onboarding data with server-side validation and error handling.",
    ],
    skills: ["React", "Node.js"],
    projects: [],
    context: "During IIT Kharagpur",
    logo: "/logos/onelot-logo.png",
  },
];

function buildRoleNode(role: RoleEntry): GraphNode {
  return assignMeta({
    id: role.id,
    label: role.label,
    type: "role",
    company: role.company,
    jobTitle: role.jobTitle,
    summary: role.summary,
    impact: role.impact,
    period: role.period,
    highlights: role.highlights,
    techs: role.skills,
    context: role.context,
    logo: role.logo,
  });
}

/**
 * Adds story-edge links with labels and visual kinds.
 *   IIT ─ ─┬─ ─ OneLot ──┐
 *           └─ ─ Ittiam ──┴──▶ Cimba
 */
function addStoryEdges(links: GraphLink[]) {
  for (const [src, tgt] of STORY_EDGES) {
    const isFromIIT = src === "role:iit";
    links.push({
      source: src,
      target: tgt,
      kind: isFromIIT ? "parallel" : "progression",
    });
  }
}

// ── Overview graph (curated, ~10 nodes) ─────────────────────────

export function buildOverviewGraph(): GraphData {
  const nodeMap = new Map<string, GraphNode>();
  const links: GraphLink[] = [];
  const allProjects = getAllProjects();
  const projectMap = new Map(allProjects.map((p) => [p.slug, p]));

  nodeMap.set(IIT_NODE.id, assignMeta(IIT_NODE));

  for (const role of ROLES) {
    nodeMap.set(role.id, buildRoleNode(role));

    for (const projSlug of role.projects) {
      const projId = `project:${projSlug}`;
      const meta = projectMap.get(projSlug);
      if (!nodeMap.has(projId) && meta) {
        nodeMap.set(projId, assignMeta({
          id: projId,
          label: meta.title,
          type: "project",
          url: `/projects/${projSlug}`,
          summary: meta.summary,
          techs: meta.stack,
        }));
      }
      if (nodeMap.has(projId)) {
        links.push({ source: role.id, target: projId });
      }
    }

    for (const skill of role.skills.slice(0, 3)) {
      const skillId = `skill:${skill}`;
      if (!nodeMap.has(skillId)) {
        nodeMap.set(skillId, { id: skillId, label: skill, type: "skill" });
      }
      links.push({ source: role.id, target: skillId });
    }
  }

  // Featured personal projects (not tied to a role) still appear in overview
  for (const proj of allProjects) {
    if (!proj.featured) continue;
    const projId = `project:${proj.slug}`;
    if (nodeMap.has(projId)) continue;
    nodeMap.set(
      projId,
      assignMeta({
        id: projId,
        label: proj.title,
        type: "project",
        url: `/projects/${proj.slug}`,
        summary: proj.summary,
        techs: proj.stack,
      }),
    );
    // Anchor featured personal work near current role for the story path
    if (nodeMap.has("role:cimba")) {
      links.push({ source: "role:cimba", target: projId });
    }
  }

  addStoryEdges(links);

  return { nodes: Array.from(nodeMap.values()), links };
}

// ── Full evolution graph ────────────────────────────────────────

export function buildEvolutionGraph(): GraphData {
  const base = buildGraphData();
  const nodeMap = new Map(base.nodes.map((n) => [n.id, n]));
  const links = [...base.links];
  const allProjects = getAllProjects();
  const projectMap = new Map(allProjects.map((p) => [p.slug, p]));

  nodeMap.set(IIT_NODE.id, assignMeta(IIT_NODE));

  for (const role of ROLES) {
    nodeMap.set(role.id, buildRoleNode(role));

    for (const skill of role.skills) {
      const skillId = `skill:${skill}`;
      if (!nodeMap.has(skillId)) {
        nodeMap.set(skillId, { id: skillId, label: skill, type: "skill" });
      }
      links.push({ source: role.id, target: skillId });
    }

    for (const proj of role.projects) {
      const projId = `project:${proj}`;
      const meta = projectMap.get(proj);
      if (!nodeMap.has(projId) && meta) {
        nodeMap.set(projId, assignMeta({
          id: projId,
          label: meta.title,
          type: "project",
          url: `/projects/${proj}`,
          summary: meta.summary,
          techs: meta.stack,
        }));
      }
      if (nodeMap.has(projId)) {
        links.push({ source: role.id, target: projId });
      }
    }
  }

  addStoryEdges(links);

  return { nodes: Array.from(nodeMap.values()), links };
}
