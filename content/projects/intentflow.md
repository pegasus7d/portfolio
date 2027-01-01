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

It works: you see the plan before it runs, and you can check every step afterwards. I built it in 24 merged pull requests, and each one is linted, tested and built automatically.

## Problem

Most AI agents decide each step as they go and do not ask first. You learn what they did when it is done.

## Approach

IntentFlow is a command-line program in Go, with an OpenAPI server. You type a sentence, the AI writes a plan, and the program runs the plan on your computer without the AI. You say yes before it runs, and you can check every step afterwards.

### Key systems

- **AI models**: OpenAI, Gemini and Hugging Face. You can change the model while it runs.
- **Tools over MCP**: in the terminal or over the API. Each person's sign-ins are kept apart and renewed, and the planner knows which tools you have.
- **Running the plan**: steps that do not wait for each other (`depends_on`) run at the same time, and a step can use the output of an earlier one.
- **Accounts**: sign-in with JWT, roles (RBAC) in PostgreSQL, and refresh tokens that change by themselves.
