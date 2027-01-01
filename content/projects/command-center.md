---
title: "Command Center"
slug: "command-center"
summary: "One page to run several AI helpers and see what they cost"
why: "You can see what every AI helper is doing, and what it costs, in one place."
outcome: "Every session's cost and progress streams live, and nothing is sent out without a click"
repo: "https://github.com/pegasus7d/Command-Center"
diagram:
  - - { name: "Python engine", note: "collects the data" }
  - - { name: "Rust API", note: "axum and a job queue" }
  - - { name: "Live page", note: "Next.js, streamed" }
  - - { name: "Your click", note: "before anything sends" }
story:
  - "Many AI helpers, many windows, no overview."
  - "Put the work, the cost and the checks on one page."
  - "Everything is in view, and nothing is sent without a click."
stack: ["Rust", "axum", "Next.js", "TypeScript", "Python", "SSE"]
date: "2026-07-12"
status: "active"
featured: true
---

## Results

One page for running and following Claude Code work, with live cost and progress for every AI helper. A single gate script runs the backend, frontend, engine and docs checks, and a commit is refused until it passes.

## Problem

An AI helper here is a Claude Code session. Running several means the important things are scattered: what each helper is doing, what it costs, which pull requests need review, and what is failing in CI.

## Approach

It runs on my computer, shows everything on one page and can start work:

- **Rust and axum API** that sends changes to the page as they happen (server-sent events), so the page never has to ask
- **Job queue** that keeps the work you start from the page, including Claude Code runs without a window
- **Next.js server-rendered UI** for work, AI helpers, cost, models and skills, with a closer look at each AI helper
- **Python engine** that collects the data and is never changed by the app
- **Human approval** on anything outbound: nothing sends without a click

### Beyond the first version

- AI helpers you can talk to, each in a live terminal
- Groups of AI helpers, each kept apart, and one that leads them
- A code knowledge graph, with a 3D view of the whole repo
