---
title: "IntentFlow"
slug: "intentflow"
summary: "Turns one sentence into a plan you approve, then runs it on your computer"
why: "Nothing runs on your computer until you have read the plan and said yes."
outcome: "Every plan is confirmed by the user before it runs, so execution stays predictable and auditable"
repo: "https://github.com/pegasus7d/IntentFlow"
diagram:
  - - { name: "One sentence", note: "plain English" }
  - - { name: "Planner", note: "AI, used once" }
  - - { name: "Your yes", note: "nothing runs without it" }
  - - { name: "Local run", note: "step by step, no AI" }
story:
  - "AI agents act first and explain later."
  - "Write the plan first, and wait for a yes."
  - "The same plan runs the same way, every time."
stack: ["Go", "PostgreSQL", "OpenAPI", "MCP", "LLM APIs"]
date: "2026-02-01"
status: "active"
featured: false
---

## Results

A working alternative to open-loop agent frameworks: every run is predictable, and every step can be checked afterwards. Built over 24 merged pull requests, with lint, tests and builds in CI.

## Problem

Most LLM agent frameworks run open-ended loops with no user confirmation before execution. This makes them unreliable for real workflows where deterministic behavior and auditability matter.

## Approach

Designed IntentFlow as a Go CLI and OpenAPI control plane implementing a compiler-style pipeline: **intent → structured plan → explicit user confirm → deterministic local execution**. Each step is inspectable and reversible.

### Key systems

- **Registry LLM backends**: OpenAI, Gemini, Hugging Face Inference — swappable at runtime via a provider registry
- **MCP orchestration**: TUI and API with per-user isolation, automatic token refresh, and workspace-aware injection for planning
- **DAG runtime**: Parallel step execution with `depends_on` references and output piping between steps
- **Auth**: Postgres-backed JWT + RBAC with automatic refresh token rotation
