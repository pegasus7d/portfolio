import { getAllProjects, getAllPosts } from "./content";
import { STORY_NODE_IDS, STORY_EDGES } from "./graph-types";
import type { GraphNode, GraphLink, GraphData, BadgeKind } from "./graph-types";

export type { NodeType, GraphNode, GraphLink, GraphData, BadgeKind, LinkKind } from "./graph-types";
export { STORY_NODE_IDS, STORY_EDGES, DEFAULT_NARRATIVE } from "./graph-types";

// ── Badge assignment rules ──────────────────────────────────────

const BADGE_RULES: Partial<Record<string, BadgeKind[]>> = {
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
  jobTitle: "Bachelor of Science, Physics",
  period: "Nov 2021 to Apr 2025",
  summary:
    "Bachelor of Science in Physics, Indian Institute of Technology, Kharagpur — built engineering skills through internships and production systems work.",
  impact: "A physics degree and two internships, at the same time.",
  highlights: [
    "Bachelor of Science in Physics at IIT Kharagpur (Nov 2021 to Apr 2025).",
    "Internships at OneLot and Ittiam while completing the degree.",
    "Open-source and project work as the bridge into production engineering.",
  ],
  techs: ["algorithms", "systems", "physics"],
  logo: "/logos/iitkgp-white.webp",
  storyOrder: 0,
};

const ROLES: RoleEntry[] = [
  {
    id: "role:cimba",
    label: "SWE @ Cimba.ai",
    company: "Cimba.ai",
    jobTitle: "Software Engineer",
    period: "May 2025 to now",
    summary:
      "Agent analytics, LLM quality testing, file ingestion and vector search for 10 enterprise customers.",
    impact:
      "Finding a user is nearly four times faster, and builds take 10 minutes instead of 31.",
    highlights: [
      "Delivered 10 enterprise customers first-time visibility into agent latency, failures and LLM spend, via a React dashboard, end to end.",
      "Reduced p99 user-lookup latency from 210 to 55 ms by removing a redundant service hop, and moved the list endpoint to server-side pagination.",
      "Rebuilt file ingestion to run CSV/XLSX asynchronously on DuckDB and S3.",
      "Designed LLM output-quality regression testing: 104 cases across 5 providers with an LLM-as-judge validator and split CI.",
      "Cut over vector search from Pinecone to Azure AI Search, agent by agent, with zero downtime for all 10 customers.",
      "Raised analytics backend test coverage from 10% to 80%, then refactored with zero regressions.",
    ],
    skills: ["Java", "React", "ECharts", "Redis", "DuckDB", "WebSocket", "Azure AI Search", "S3"],
    projects: ["usage-insights"],
    logo: "/logos/cimba-2.svg",
  },
  {
    id: "role:ittiam",
    label: "SWE Intern @ Ittiam",
    company: "Ittiam Systems",
    jobTitle: "Software Engineer Intern",
    period: "Jun to Jul 2024",
    summary:
      "Built a distributed video encoding pipeline with queue-driven autoscaling, and fixed A/V sync in production videos.",
    impact:
      "Machines sit idle 35% less, and sound stays in sync across more than 20 videos.",
    highlights: [
      "Architected a 3-tier distributed encoding pipeline, using Redis and BullMQ to spread 10–20 concurrent jobs across workers.",
      "Implemented KEDA autoscaling on queue depth, scaling workers from 1 to 5.",
      "Removed redundant media copies between workers using NFS shared storage.",
      "Eliminated A/V sync failures by redesigning chunked-media processing with FFmpeg split-and-stitch.",
      "Built a 5-service Kubernetes dev stack on Minikube, halving environment setup time.",
    ],
    skills: ["FFmpeg", "NFS", "KEDA", "Redis", "BullMQ", "Docker", "Kubernetes"],
    projects: ["distributed-encode"],
    context: "During IIT Kharagpur",
    logo: "/logos/ittiam-white-276.webp",
  },
  {
    id: "role:onelot",
    label: "SWE Intern @ OneLot",
    company: "OneLot",
    jobTitle: "Software Engineer Intern",
    period: "Dec 2023 to Apr 2024",
    summary:
      "Built onboarding and identity verification: validated Node.js APIs and a guided multi-step React workflow.",
    impact:
      "Improved data quality across 1,000 applications.",
    highlights: [
      "Streamlined onboarding and KYC processing with validated Node.js APIs and consistent error handling.",
      "Built a guided multi-step React workflow with persistent state and inline validation, preventing data loss during navigation.",
      "Unified 3 verification methods in one workflow: ID upload, selfie capture and document submission.",
    ],
    skills: ["React", "Node.js"],
    projects: [],
    context: "During IIT Kharagpur",
    logo: "/logos/onelot-295.webp",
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
