---
title: "Command Center"
slug: "command-center"
summary: "One page to run several AI coding helpers and see what they cost"
why: "You can see what every AI worker is doing, and what it costs, in one place."
outcome: "Every session's cost and progress streams live, and nothing is sent out without a click"
repo: "https://github.com/pegasus7d/Command-Center"
diagram:
  - - { name: "Python engine", note: "collects the data" }
  - - { name: "Rust API", note: "axum and a job queue" }
  - - { name: "Live page", note: "Next.js, streamed" }
  - - { name: "Your click", note: "before anything sends" }
story:
  - "Many AI workers, many windows, no overview."
  - "Put the work, the cost and the checks on one page."
  - "Everything is in view, and nothing is sent without a click."
stack: ["Rust", "axum", "Next.js", "TypeScript", "Python", "SSE"]
date: "2026-07-12"
status: "active"
featured: true
---

## Results

One page for running and following Claude Code work, with live cost and progress for every session. A single gate script runs the backend, frontend, engine and docs checks, and a commit is refused until it passes.

## Problem

Running several Claude Code sessions means the important things are scattered: what each session is doing, what it costs, which pull requests need review, and what is failing in CI.

## Approach

Built a local command center that shows it all on one page and can start work from it:

- **Rust + axum API** that serves one typed page of data and streams live status over **server-sent events**, with no polling
- **Durable job queue** for flows started from the page, including headless Claude Code runs from a prompt bar
- **Next.js server-rendered UI** for work, sessions, cost, models and skills, with a drill-down for each session
- **Python engine** that collects the data and is never changed by the app
- **Human approval** on anything outbound: nothing sends without a click

### Beyond the first version

- Interactive worker sessions with live terminals
- Isolated fleets of agents with an orchestrator
- A code knowledge graph, with a 3D view of the whole repo
