---
title: "AI Workspace"
slug: "cimba"
summary: "The Cimba.ai product: ask your business a question, and act on the answer. I work on the screens, the server and the AI behind them"
why: "A shop owner can ask a question in plain English and act on the answer, without writing code."
outcome: "719 commits since May 2025, across the product, the backend and the AI agents"
proof:
  - { label: "Opening a month of questions", before: 8.5, after: 0.1, from: "8–9 s", to: "0.1 s" }
  - { label: "Exporting a month", before: 38, after: 6, from: "37–39 s", to: "5–7 s" }
  - { label: "Restarting everything for development", before: 121, after: 50, from: "121 s", to: "50 s" }
story:
  - "Business answers are buried in a dozen tools."
  - "Ask in plain English, then approve what happens next."
  - "One place to ask, approve and see the result."
stack: ["Java", "React", "PostgreSQL", "DuckDB", "Redis", "LLM APIs"]
date: "2026-07-20"
status: "active"
featured: true
---

## Results

- 719 commits since my first change was merged on 15 May 2025
- 462 merged pull requests in the last seven months of 2026

The speed figures above were measured on my own computer.

## What I built

- **Connections**: pages where an admin chooses who can use each app and what it may do
- **An assistant for usage questions**: ask in plain English, get the same numbers as the dashboard
- **Review before writing**: people see, edit and approve every change before it happens
- **Dashboards on live business data**, with CSV and Excel export
- **An online shop workspace**: connect a store, watch the first import, invite the team
- **WhatsApp**: messages that arrive in order and only once, even if a server stops

## How I like to build

- **Make the next one easy.** Every connector shares one engine, so adding a new source is much less work.
- **Pay for AI once.** When a result can be repeated, it is saved and run again without the AI.
- **Keep people in charge.** The AI suggests, and a person decides.
